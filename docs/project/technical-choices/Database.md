# Database: PostgreSQL

## Decision

Use **PostgreSQL** for AREA's persistent application data. The core model has
clear relationships: users own connected services and workflows, and
workflows produce executions. Relational constraints help enforce these
relationships. JSONB can hold connector-specific configuration where fields
vary between services.

The choice is architectural. It does not mean that the production schema,
migrations, or database operations are already implemented.

## Why PostgreSQL

| What AREA needs | How PostgreSQL answers it | Basis |
|---|---|---|
| Users own connections, workflows and executions | Foreign keys and constraints enforce the ownership chain in the data itself | Design reasoning |
| A hook must never treat the same event as new twice, even after a restart | A unique constraint on the workflow and the event identifier, written with `INSERT ... ON CONFLICT DO NOTHING`, makes de-duplication atomic and persisted | Design reasoning; to verify with a restart test |
| The scheduler and retries must work without a message broker | Pending work lives in a table and is claimed with `SELECT ... FOR UPDATE SKIP LOCKED`, so two workers never take the same job; failed work can be kept in a dead-letter table | Design reasoning; to verify |
| An execution and its steps must be written together or not at all | Transactions | Database capability |
| Connector configuration varies between services, but core fields must stay typed | Typed columns for integrity-critical fields; JSONB, with indexes if needed, for bounded connector parameters | Design reasoning |
| Schema changes must be reviewable and safe | Schema changes can run inside a transaction, so a failed migration rolls back as a whole | Database capability |
| History and metrics (mobile history, failures per workflow) | SQL aggregation with indexes on user and time | Design reasoning |
| Team direction | The team already leans towards PostgreSQL | Team experience (declared) |

## Why not the others

| Option | What it offers | Why we did not choose it for AREA | What would make us reconsider |
|---|---|---|---|
| MySQL | Relational constraints, transactions, JSON support, row locking with `SKIP LOCKED`: a comparable choice for conventional application data | No capability outweighs the team's PostgreSQL direction. The differences that tilt the balance are small: JSONB offers richer indexing and operators than MySQL's JSON, and DDL statements commit implicitly in MySQL, so a multi-step migration cannot be rolled back as a whole | A hosting or team constraint that makes MySQL the better-supported option |
| MongoDB | Flexible document structure for variable data | Our data is mostly relational: ownership, executions linked to workflows, history queried across them. Flexibility is only needed for bounded connector parameters, which JSONB covers. Multi-document transactions need a replica-set deployment, which adds operational weight to the container stack. Relationships and consistency rules would have to be handled explicitly in the application | The product evolves towards mostly schemaless payloads with few relationships |

PostgreSQL was preferred because AREA combines relational ownership and
execution data with some service-specific configuration that benefits from
flexibility.

## Accepted trade-offs

| Cost we accept | How we handle it |
|---|---|
| Schema and migration discipline is required | Migrations reviewed together with application changes |
| JSONB could become a substitute for modelling common fields | Core fields stay typed and relational; JSONB only for bounded connector parameters, validated at the API boundary |
| One more container to run, back up and restore | Backups are protected and restoration is tested (see below) |
| The database choice does not prevent authorization bugs | Ownership checks stay in the application server |

## Data modelling guidance

Keep commonly queried and integrity-critical fields typed and relational:
owner IDs, workflow state, service connection IDs, execution status, and
timestamps. Use JSONB for bounded connector-specific parameters or payload
metadata, with explicit validation at the API boundary.

Do not store access tokens as ordinary unprotected JSONB fields. Delegated
service credentials need a dedicated protection and rotation strategy.
Workflow execution data should be retained only as long as needed and should
not inadvertently preserve secrets returned by external services.

## Operational and security requirements

- Use migrations for schema changes and review them with application changes.
- Give the runtime a database role with only the permissions it needs.
- Restrict database network access to application and administrative paths.
- Protect backups and test restoration procedures.
- Define retention and deletion behaviour for accounts, service connections,
  and execution records.
- Parameterize queries and enforce ownership checks in the application
  server; database selection does not prevent authorization bugs.
