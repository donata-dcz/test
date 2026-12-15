"""Initial schema: accounts, service connections, workflows, hooks and run history.

See app/models for what each table holds and docs/developer/WorkflowModel.md for the
workflow rules the constraints enforce.

Revision ID: 0001
Revises: 
Create Date: 2026-12-12 13:08:15.991502

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '0001'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table('users',
    sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
    sa.Column('username', sa.String(length=64), nullable=False),
    sa.Column('email', sa.String(length=320), nullable=False),
    sa.Column('email_confirmed_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('language', sa.String(length=2), server_default='fr', nullable=False),
    sa.Column('theme', sa.String(length=6), server_default='system', nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.CheckConstraint("language IN ('fr', 'en')", name=op.f('ck_users_language')),
    sa.CheckConstraint("theme IN ('light', 'dark', 'system')", name=op.f('ck_users_theme')),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_users'))
    )
    op.create_index('uq_users_email_lower', 'users', [sa.literal_column('lower(email)')], unique=True)
    op.create_index('uq_users_username_lower', 'users', [sa.literal_column('lower(username)')], unique=True)
    op.create_table('credentials',
    sa.Column('user_id', sa.Uuid(), nullable=False),
    sa.Column('password_hash', sa.String(length=255), nullable=False),
    sa.Column('changed_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_credentials_user_id_users'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('user_id', name=op.f('pk_credentials'))
    )
    op.create_table('identities',
    sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
    sa.Column('user_id', sa.Uuid(), nullable=False),
    sa.Column('provider', sa.String(length=32), nullable=False),
    sa.Column('subject', sa.String(length=255), nullable=False),
    sa.Column('email', sa.String(length=320), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.CheckConstraint("provider IN ('google')", name=op.f('ck_identities_provider')),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_identities_user_id_users'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_identities')),
    sa.UniqueConstraint('provider', 'subject', name=op.f('uq_identities_provider_subject')),
    sa.UniqueConstraint('user_id', 'provider', name=op.f('uq_identities_user_id_provider'))
    )
    op.create_table('service_connections',
    sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
    sa.Column('user_id', sa.Uuid(), nullable=False),
    sa.Column('service', sa.String(length=64), nullable=False),
    sa.Column('account', sa.String(length=320), nullable=False),
    sa.Column('status', sa.String(length=16), server_default='connected', nullable=False),
    sa.Column('access_token_encrypted', sa.LargeBinary(), nullable=False),
    sa.Column('refresh_token_encrypted', sa.LargeBinary(), nullable=True),
    sa.Column('token_expires_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('token_refreshed_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('scopes', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=False),
    sa.Column('denied', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=False),
    sa.Column('connected_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('expired_at', sa.DateTime(timezone=True), nullable=True),
    sa.CheckConstraint("status IN ('connected', 'expired')", name=op.f('ck_service_connections_status')),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_service_connections_user_id_users'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_service_connections')),
    sa.UniqueConstraint('user_id', 'service', name=op.f('uq_service_connections_user_id_service'))
    )
    op.create_table('workflows',
    sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
    sa.Column('owner_id', sa.Uuid(), nullable=False),
    sa.Column('name', sa.String(length=100), nullable=False),
    sa.Column('description', sa.String(length=500), server_default='', nullable=False),
    sa.Column('enabled', sa.Boolean(), server_default='false', nullable=False),
    sa.Column('disabled_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('version', sa.Integer(), server_default='1', nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.CheckConstraint('length(btrim(name)) BETWEEN 1 AND 100', name=op.f('ck_workflows_name')),
    sa.CheckConstraint('length(description) <= 500', name=op.f('ck_workflows_description')),
    sa.ForeignKeyConstraint(['owner_id'], ['users.id'], name=op.f('fk_workflows_owner_id_users'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_workflows'))
    )
    op.create_index('ix_workflows_owner_id_updated_at', 'workflows', ['owner_id', sa.literal_column('updated_at DESC')], unique=False)
    op.create_table('hook_events',
    sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
    sa.Column('workflow_id', sa.Uuid(), nullable=False),
    sa.Column('event_key', sa.String(length=255), nullable=False),
    sa.Column('seen_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['workflow_id'], ['workflows.id'], name=op.f('fk_hook_events_workflow_id_workflows'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_hook_events')),
    sa.UniqueConstraint('workflow_id', 'event_key', name=op.f('uq_hook_events_workflow_id_event_key'))
    )
    op.create_table('hook_states',
    sa.Column('workflow_id', sa.Uuid(), nullable=False),
    sa.Column('cursor', postgresql.JSONB(astext_type=sa.Text()), server_default='{}', nullable=False),
    sa.Column('next_check_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('last_checked_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('consecutive_failures', sa.Integer(), server_default='0', nullable=False),
    sa.Column('last_error', sa.Text(), nullable=True),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['workflow_id'], ['workflows.id'], name=op.f('fk_hook_states_workflow_id_workflows'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('workflow_id', name=op.f('pk_hook_states'))
    )
    op.create_index('ix_hook_states_next_check_at', 'hook_states', ['next_check_at'], unique=False)
    op.create_table('workflow_steps',
    sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
    sa.Column('workflow_id', sa.Uuid(), nullable=False),
    sa.Column('node_id', sa.String(length=16), nullable=False),
    sa.Column('kind', sa.String(length=16), nullable=False),
    sa.Column('branch', sa.String(length=8), nullable=False),
    sa.Column('position', sa.Integer(), nullable=False),
    sa.Column('service', sa.String(length=64), nullable=True),
    sa.Column('name', sa.String(length=64), nullable=True),
    sa.Column('params', postgresql.JSONB(astext_type=sa.Text()), server_default='{}', nullable=False),
    sa.Column('on_missing', sa.String(length=8), server_default='fail', nullable=False),
    sa.Column('condition_left', sa.String(length=160), nullable=True),
    sa.Column('condition_operator', sa.String(length=16), nullable=True),
    sa.Column('condition_right', sa.String(length=500), nullable=True),
    sa.CheckConstraint("(kind = 'trigger' AND node_id = 'trigger' AND branch = 'main' AND position = 0 AND service IS NOT NULL AND name IS NOT NULL) OR (kind = 'reaction' AND node_id ~ '^node_[0-9]+$' AND service IS NOT NULL AND name IS NOT NULL) OR (kind = 'condition' AND node_id = 'cond_1' AND branch = 'main' AND service IS NULL AND name IS NULL AND condition_left IS NOT NULL AND condition_operator IN ('equals', 'not_equals', 'contains', 'not_contains') AND length(btrim(condition_right)) BETWEEN 1 AND 500)", name=op.f('ck_workflow_steps_shape')),
    sa.CheckConstraint("branch IN ('main', 'if_true', 'if_false')", name=op.f('ck_workflow_steps_branch')),
    sa.CheckConstraint("kind IN ('trigger', 'reaction', 'condition')", name=op.f('ck_workflow_steps_kind')),
    sa.CheckConstraint("on_missing IN ('fail', 'skip', 'empty')", name=op.f('ck_workflow_steps_on_missing')),
    sa.CheckConstraint('position >= 0', name=op.f('ck_workflow_steps_position')),
    sa.ForeignKeyConstraint(['workflow_id'], ['workflows.id'], name=op.f('fk_workflow_steps_workflow_id_workflows'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_workflow_steps')),
    sa.UniqueConstraint('workflow_id', 'branch', 'position', name=op.f('uq_workflow_steps_workflow_id_branch_position')),
    sa.UniqueConstraint('workflow_id', 'node_id', name=op.f('uq_workflow_steps_workflow_id_node_id'))
    )
    op.create_index('ix_workflow_steps_trigger_service_name', 'workflow_steps', ['service', 'name'], unique=False, postgresql_where=sa.text("kind = 'trigger'"))
    op.create_table('executions',
    sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
    sa.Column('number', sa.BigInteger(), sa.Identity(always=False), nullable=False),
    sa.Column('workflow_id', sa.Uuid(), nullable=False),
    sa.Column('owner_id', sa.Uuid(), nullable=False),
    sa.Column('hook_event_id', sa.Uuid(), nullable=True),
    sa.Column('workflow_version', sa.Integer(), nullable=False),
    sa.Column('definition', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
    sa.Column('status', sa.String(length=8), server_default='pending', nullable=False),
    sa.Column('event', sa.String(length=255), server_default='', nullable=False),
    sa.Column('origin_source', sa.String(length=64), nullable=False),
    sa.Column('origin_identifier', sa.String(length=255), nullable=False),
    sa.Column('origin_received_at', sa.DateTime(timezone=True), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('finished_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('error', sa.Text(), nullable=True),
    sa.Column('explanation', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=False),
    sa.Column('steps_total', sa.Integer(), server_default='0', nullable=False),
    sa.Column('steps_executed', sa.Integer(), server_default='0', nullable=False),
    sa.CheckConstraint("status IN ('pending', 'running', 'success', 'failed', 'skipped')", name=op.f('ck_executions_status')),
    sa.CheckConstraint('steps_executed <= steps_total', name=op.f('ck_executions_steps_count')),
    sa.ForeignKeyConstraint(['hook_event_id'], ['hook_events.id'], name=op.f('fk_executions_hook_event_id_hook_events'), ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['owner_id'], ['users.id'], name=op.f('fk_executions_owner_id_users'), ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['workflow_id'], ['workflows.id'], name=op.f('fk_executions_workflow_id_workflows'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_executions')),
    sa.UniqueConstraint('number', name=op.f('uq_executions_number'))
    )
    op.create_index('ix_executions_created_at', 'executions', ['created_at'], unique=False)
    op.create_index(op.f('ix_executions_hook_event_id'), 'executions', ['hook_event_id'], unique=False)
    op.create_index('ix_executions_owner_id_created_at', 'executions', ['owner_id', sa.literal_column('created_at DESC')], unique=False)
    op.create_index('ix_executions_owner_id_status_created_at', 'executions', ['owner_id', 'status', sa.literal_column('created_at DESC')], unique=False)
    op.create_index('ix_executions_pending', 'executions', ['created_at'], unique=False, postgresql_where=sa.text("status = 'pending'"))
    op.create_index('ix_executions_workflow_id_created_at', 'executions', ['workflow_id', sa.literal_column('created_at DESC')], unique=False)
    op.create_table('execution_steps',
    sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
    sa.Column('execution_id', sa.Uuid(), nullable=False),
    sa.Column('position', sa.Integer(), nullable=False),
    sa.Column('node_id', sa.String(length=16), nullable=False),
    sa.Column('kind', sa.String(length=16), nullable=False),
    sa.Column('branch', sa.String(length=8), nullable=True),
    sa.Column('status', sa.String(length=8), nullable=False),
    sa.Column('input', postgresql.JSONB(astext_type=sa.Text()), server_default='{}', nullable=False),
    sa.Column('output', postgresql.JSONB(astext_type=sa.Text()), server_default='{}', nullable=False),
    sa.Column('error', sa.Text(), nullable=True),
    sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('finished_at', sa.DateTime(timezone=True), nullable=True),
    sa.CheckConstraint("branch IS NULL OR branch IN ('if_true', 'if_false')", name=op.f('ck_execution_steps_branch')),
    sa.CheckConstraint("kind IN ('trigger', 'reaction', 'condition')", name=op.f('ck_execution_steps_kind')),
    sa.CheckConstraint("status IN ('success', 'failed', 'skipped', 'not_run')", name=op.f('ck_execution_steps_status')),
    sa.ForeignKeyConstraint(['execution_id'], ['executions.id'], name=op.f('fk_execution_steps_execution_id_executions'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_execution_steps')),
    sa.UniqueConstraint('execution_id', 'position', name=op.f('uq_execution_steps_execution_id_position'))
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table('execution_steps')
    op.drop_index('ix_executions_workflow_id_created_at', table_name='executions')
    op.drop_index('ix_executions_pending', table_name='executions', postgresql_where=sa.text("status = 'pending'"))
    op.drop_index('ix_executions_owner_id_status_created_at', table_name='executions')
    op.drop_index('ix_executions_owner_id_created_at', table_name='executions')
    op.drop_index(op.f('ix_executions_hook_event_id'), table_name='executions')
    op.drop_index('ix_executions_created_at', table_name='executions')
    op.drop_table('executions')
    op.drop_index('ix_workflow_steps_trigger_service_name', table_name='workflow_steps', postgresql_where=sa.text("kind = 'trigger'"))
    op.drop_table('workflow_steps')
    op.drop_index('ix_hook_states_next_check_at', table_name='hook_states')
    op.drop_table('hook_states')
    op.drop_table('hook_events')
    op.drop_index('ix_workflows_owner_id_updated_at', table_name='workflows')
    op.drop_table('workflows')
    op.drop_table('service_connections')
    op.drop_table('identities')
    op.drop_table('credentials')
    op.drop_index('uq_users_username_lower', table_name='users')
    op.drop_index('uq_users_email_lower', table_name='users')
    op.drop_table('users')
