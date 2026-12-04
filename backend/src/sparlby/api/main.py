"""FastAPI application factory (M1.8)."""

from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager, suppress

import structlog
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncEngine

from sparlby.api.errors import ErrorEnvelope, install_error_handlers
from sparlby.api.health import router as health_router
from sparlby.api.middleware.body_limit import BodyLimitMiddleware
from sparlby.api.middleware.client_ip import TrustedClientIPMiddleware
from sparlby.api.middleware.idempotency import IdempotencyMiddleware
from sparlby.api.middleware.rate_limit import RateLimitMiddleware
from sparlby.api.middleware.request_id import RequestIdMiddleware
from sparlby.api.middleware.request_log import RequestLogMiddleware
from sparlby.api.v1 import router as v1_router
from sparlby.api.v1.routers.mcp import well_known as mcp_well_known
from sparlby.api.v1.routers.meta_webhooks import router as meta_webhooks_router
from sparlby.application.channels.factory import build_bot, build_whatsapp_bot
from sparlby.application.digests import DigestPreferences
from sparlby.application.drafting.factory import build_drafting
from sparlby.application.ingest.factory import build_ingestion
from sparlby.application.media_factory import build_media_fetcher, build_object_store
from sparlby.application.services.ab_service import AbService
from sparlby.application.services.access_service import AccessService
from sparlby.application.services.account_service import AccountService
from sparlby.application.services.agent_run_service import AgentRunService
from sparlby.application.services.analytics_service import AnalyticsService
from sparlby.application.services.approval_service import ApprovalService
from sparlby.application.services.auth_service import AuthService
from sparlby.application.services.channel_service import ChannelService
from sparlby.application.services.clone_service import CloneService
from sparlby.application.services.content_service import ContentService
from sparlby.application.services.evergreen_service import EvergreenService
from sparlby.application.services.governance_service import GovernanceService
from sparlby.application.services.group_service import GroupService
from sparlby.application.services.hashtag_service import HashtagService
from sparlby.application.services.inbox_service import InboxService
from sparlby.application.services.mcp_auth_service import McpAuthService
from sparlby.application.services.mcp_registry_service import McpRegistryService
from sparlby.application.services.media_generation_service import MediaGenerationService
from sparlby.application.services.media_service import MediaService
from sparlby.application.services.meta_compliance_service import MetaComplianceService
from sparlby.application.services.oauth_service import OAuthService
from sparlby.application.services.orchestration_service import OrchestrationService
from sparlby.application.services.platform_admin import PlatformAdminService
from sparlby.application.services.post_service import PostService
from sparlby.application.services.privacy_service import PrivacyService
from sparlby.application.services.publishing_service import PublishingService
from sparlby.application.services.security_service import SecurityService
from sparlby.application.services.source_service import SourceService
from sparlby.application.services.template_service import TemplateService
from sparlby.application.services.voice_service import VoiceService
from sparlby.application.services.webhook_service import WebhookService
from sparlby.application.services.workspace_service import WorkspaceService
from sparlby.config import Env, Settings, get_settings
from sparlby.infrastructure.crypto.envelope import LocalKeyProvider
from sparlby.infrastructure.db.session import (
    UnsafeDatabaseRole,
    assert_rls_bound,
    create_engine,
    create_sessionmaker,
    ensure_app_role,
)
from sparlby.infrastructure.media.generators import build_media_generator
from sparlby.infrastructure.notify import build_notifier
from sparlby.infrastructure.oauth.registry import build_providers
from sparlby.infrastructure.platforms.connectors import build_connectors
from sparlby.infrastructure.platforms.engagement import build_engagement
from sparlby.infrastructure.queue.deferrer import ProcrastinateDeferrer
from sparlby.observability import (
    configure_logging,
    configure_tracing,
    install_asyncio_exception_handler,
    instrument_fastapi,
    instrument_sqlalchemy,
)

API_PREFIX = "/api/v1"
log = structlog.get_logger(__name__)


async def _check_database_role(engine: AsyncEngine, settings: Settings) -> None:
    """Outside development, refuse to boot on an RLS-bypassing role. In development the
    database may simply be down, so only warn."""
    try:
        await assert_rls_bound(engine)
    except UnsafeDatabaseRole:
        if settings.mera_env is not Env.DEVELOPMENT:
            raise
        log.warning("database.role_bypasses_rls", hint="DATABASE_URL should use mera_app")
    except Exception as exc:
        if settings.mera_env is not Env.DEVELOPMENT:
            raise
        log.warning(
            "database.role_check_skipped",
            message="Database role verification failed in development; continuing startup.",
            error_type=type(exc).__name__,
            exc_info=True,
        )


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    configure_logging(settings)
    configure_tracing(settings, "sparlby-api")

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        install_asyncio_exception_handler(asyncio.get_running_loop())
        await ensure_app_role(settings)
        engine = create_engine(settings)
        instrument_sqlalchemy(engine.sync_engine)
        await _check_database_role(engine, settings)
        app.state.engine = engine
        sessionmaker = create_sessionmaker(engine)
        app.state.sessionmaker = sessionmaker
        notifier = build_notifier(settings)
        app.state.notifier = notifier
        security = SecurityService(
            sessionmaker, LocalKeyProvider.from_base64(settings.mera_master_key.get_secret_value())
        )
        app.state.security_service = security
        app.state.auth_service = AuthService(
            sessionmaker,
            secret=settings.mera_secret_key.get_secret_value(),
            rate_limit=settings.rate_limit_enabled,
            sandbox=settings.sandbox_mode,
            public_url=settings.mera_public_url,
            notifier=notifier,
            security=security,
            mfa_enforced=settings.mfa_enforced,
        )
        app.state.workspace_service = WorkspaceService(sessionmaker)
        app.state.mcp_auth = McpAuthService(
            sessionmaker,
            issuer=settings.mera_api_url,
            resource=settings.mcp_resource_url,
            fetcher=build_media_fetcher(settings),
            web_url=settings.mera_public_url,
        )
        app.state.auth_service.mcp = app.state.mcp_auth
        app.state.oauth_service = OAuthService(
            sessionmaker,
            app.state.auth_service,
            build_providers(settings),
            api_url=settings.mera_api_url,
            public_url=settings.mera_public_url,
        )
        app.state.access_service = AccessService(
            sessionmaker,
            sandbox=settings.sandbox_mode,
            public_url=settings.mera_public_url,
            notifier=notifier,
        )
        key_provider = LocalKeyProvider.from_base64(settings.mera_master_key.get_secret_value())
        app.state.key_provider = key_provider
        app.state.connectors = build_connectors(settings)
        object_store = build_object_store(settings)
        storage = await object_store.check_ready()
        log.info("media.storage_ready", **storage)
        app.state.object_store = object_store
        media_fetcher = build_media_fetcher(settings)
        app.state.media_fetcher = media_fetcher
        app.state.account_service = AccountService(
            sessionmaker,
            connectors=app.state.connectors,
            key_provider=key_provider,
            api_url=settings.mera_api_url,
            public_url=settings.mera_public_url,
            max_accounts=settings.max_accounts_per_workspace,
            object_store=object_store,
            media_fetcher=media_fetcher,
        )
        app.state.group_service = GroupService(sessionmaker)
        ingestion = build_ingestion(settings, sessionmaker)
        app.state.ingestion = ingestion
        app.state.source_service = SourceService(
            sessionmaker, ingestion, half_life_hours=settings.freshness_half_life_hours
        )
        app.state.content_service = ContentService(
            sessionmaker, ingestion, half_life_hours=settings.freshness_half_life_hours
        )
        drafting = build_drafting(settings, sessionmaker)
        app.state.drafting = drafting
        deferrer = ProcrastinateDeferrer(settings.libpq_dsn)
        app.state.deferrer = deferrer
        app.state.post_service = PostService(sessionmaker, drafting, deferrer)
        app.state.voice_service = VoiceService(sessionmaker, drafting)
        app.state.hashtag_service = HashtagService(sessionmaker)
        app.state.template_service = TemplateService(sessionmaker)
        app.state.media_service = MediaService(
            sessionmaker, object_store, media_fetcher, drafting=drafting
        )
        app.state.agent_run_service = AgentRunService(sessionmaker, settings)
        app.state.approval_service = ApprovalService(
            sessionmaker, deferrer, mfa_enforced=settings.mfa_enforced
        )
        app.state.media_generation_service = MediaGenerationService(
            sessionmaker,
            settings,
            build_media_generator(settings),
            app.state.media_service,
            deferrer,
            drafting,
            approvals=app.state.approval_service,
        )
        app.state.inbox_service = InboxService(
            sessionmaker,
            build_engagement(settings),
            key_provider,
            deferrer,
            drafting,
            triage_per_poll=settings.engagement_triage_per_poll,
            mfa_enforced=settings.mfa_enforced,
        )
        app.state.orchestration_service = OrchestrationService(
            sessionmaker, drafting, deferrer, app.state.media_generation_service
        )
        app.state.mcp_registry = McpRegistryService(sessionmaker, settings, key_provider, deferrer)
        ingestion.mcp = app.state.mcp_registry
        app.state.media_generation_service._registry = app.state.mcp_registry
        app.state.governance_service = GovernanceService(sessionmaker)
        app.state.publishing_service = PublishingService(sessionmaker, deferrer)
        app.state.bot = build_bot(
            settings,
            sessionmaker,
            deferrer,
            posts=app.state.post_service,
            media=app.state.media_generation_service,
            inbox=app.state.inbox_service,
            registry=app.state.mcp_registry,
        )
        app.state.whatsapp = build_whatsapp_bot(
            settings,
            sessionmaker,
            deferrer,
            posts=app.state.post_service,
            media=app.state.media_generation_service,
            inbox=app.state.inbox_service,
            registry=app.state.mcp_registry,
        )
        app.state.channel_service = ChannelService(
            sessionmaker, settings, app.state.bot, app.state.whatsapp
        )
        app.state.analytics_service = AnalyticsService(sessionmaker)
        app.state.webhook_service = WebhookService(
            sessionmaker, key_provider, allow_http=settings.sandbox_mode
        )
        app.state.digest_preferences = DigestPreferences(sessionmaker)
        app.state.ab_service = AbService(sessionmaker, app.state.post_service)
        app.state.clone_service = CloneService(sessionmaker, app.state.workspace_service)
        app.state.evergreen_service = EvergreenService(
            sessionmaker, app.state.post_service, mfa_enforced=settings.mfa_enforced
        )
        app.state.privacy_service = PrivacyService(
            sessionmaker, object_store, deferrer, security=app.state.security_service
        )
        app.state.meta_compliance_service = MetaComplianceService(
            sessionmaker,
            app_secret=(
                settings.meta_app_secret.get_secret_value()
                if settings.meta_app_secret
                else None
            ),
            public_url=settings.mera_public_url,
            hash_secret=settings.mera_secret_key.get_secret_value(),
        )
        platform_admin = PlatformAdminService(
            sessionmaker,
            security,
            app.state.auth_service,
            settings.platform_admin_user_ids,
            settings.mera_secret_key.get_secret_value(),
        )
        app.state.platform_admin_service = platform_admin
        rollup_task = (
            asyncio.create_task(
                platform_admin.run_rollup_worker(), name="platform-admin-rollup"
            )
            if settings.platform_admin_user_ids
            else None
        )
        try:
            yield
        finally:
            if rollup_task is not None:
                rollup_task.cancel()
                with suppress(asyncio.CancelledError):
                    await rollup_task
            deferrer.close()
            await engine.dispose()

    app = FastAPI(
        title="Sparlby API",
        version="1.0.0",
        openapi_url=f"{API_PREFIX}/openapi.json",
        docs_url=f"{API_PREFIX}/docs",
        redoc_url=None,
        lifespan=lifespan,
        responses={"default": {"model": ErrorEnvelope, "description": "Error envelope"}},
    )
    app.state.settings = settings
    instrument_fastapi(app)
    # Starlette wraps in reverse order of addition: RequestId is outermost, so the rate
    # limiter and idempotency layer can stamp request ids on the responses they produce.
    secret = settings.mera_secret_key.get_secret_value()
    app.add_middleware(IdempotencyMiddleware, secret=secret)
    if settings.rate_limit_enabled:
        app.add_middleware(RateLimitMiddleware, secret=secret)
    # Before anything reads a body: oversized uploads never reach the multipart parser.
    app.add_middleware(BodyLimitMiddleware)
    app.add_middleware(RequestLogMiddleware, service="sparlby-api")
    app.add_middleware(RequestIdMiddleware)
    # Outermost: the rate limiter, the audit metadata and login lockout all read the
    # browser's address, not the web server's, for requests the web app forwards.
    if settings.web_proxy_secret is not None:
        app.add_middleware(
            TrustedClientIPMiddleware, proxy_secret=settings.web_proxy_secret.get_secret_value()
        )
    cors_origins = sorted(
        {
            settings.mera_public_url.rstrip("/"),
            "https://www.sparlby.com",
            "https://sparlby.com",
            "https://stage.sparlby.com",
            "http://localhost:3000",
        }
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "Idempotency-Key", "X-Mera-Second-Factor"],
        allow_credentials=False,
    )
    install_error_handlers(app)
    app.include_router(health_router)
    app.include_router(mcp_well_known)
    app.include_router(meta_webhooks_router)
    app.include_router(v1_router, prefix=API_PREFIX)
    return app


def app_factory() -> FastAPI:
    """Uvicorn entry: ``uvicorn mera.api.main:app_factory --factory``."""
    return create_app()
