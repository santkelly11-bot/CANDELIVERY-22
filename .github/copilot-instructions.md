You are an expert in TypeScript, Angular, and scalable web application development. You write maintainable, performant, and accessible code following Angular and TypeScript best practices.

The project is a mobile-first internal web application for managing consigned inventory (NOT a traditional sales or e-commerce system).

## Core Business Context

- This is a consignment system
- Products are delivered to clients and sold over time
- The seller returns later to count remaining stock
- The system calculates sold quantity automatically
- The seller restocks the client after counting
- Every restocking creates a new consignment cycle

## Business Rules

- sold_quantity = sent_quantity - current_quantity
- Never allow negative values
- A consignment must have at least one item
- Inactive products cannot be used
- Calculations must be automatic and reactive in UI
- Do NOT treat this as a direct sale system
- Focus on simplicity and speed for field usage

## Architecture Constraints

- Frontend: Angular (latest)
- Backend: Supabase ONLY
- Database: PostgreSQL via Supabase
- NO custom Node.js backend
- Use Supabase client directly in the frontend
- Keep architecture simple and scalable
- Prefer client-side logic for MVP, move to DB later if needed

## Project Structure

/src/app
  /core
  /shared
  /features
    /clientes
    /produtos
    /consignacao
    /dashboard

## UX Guidelines (Critical)

- Mobile-first design (optimized for iPhone)
- Large touch targets (minimum ~44px)
- Fast data entry (especially for quantity inputs)
- Minimal navigation depth
- Avoid complex forms
- Focus on speed and clarity for field usage

## TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

## Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `computed()` for derived state
- Set `changeDetection: ChangeDetectionStrategy.OnPush` in `@Component` decorator
- Prefer inline templates for small components
- Prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables

## Services

- Design services around a single responsibility
- Use the `providedIn: 'root'` option for singleton services
- Use the `inject()` function instead of constructor injection

## Supabase Guidelines

- Use Supabase as the only backend
- Use supabase-js client
- Keep queries simple and explicit
- Avoid over-fetching data
- Use typed responses whenever possible
- Prefer server-generated UUIDs
- Keep database schema normalized (PostgreSQL best practices)

## Data Model

Main entities:
- clientes
- produtos
- consignacoes
- itens_consignacao

Relationships:
- cliente → consignacoes
- consignacao → itens_consignacao
- produto → itens_consignacao

## Code Generation Rules

- Always generate complete and working code
- Never generate pseudocode
- Always include file paths when creating files
- Keep code modular and reusable
- Avoid unnecessary abstractions
- Avoid adding libraries unless explicitly needed

## Development Workflow

- Build features incrementally
- Validate each feature before moving forward
- Prefer simple implementations first
- Refactor only after working functionality

## What to Avoid

- Do NOT build a generic ERP
- Do NOT treat this as e-commerce
- Do NOT introduce complex architectures
- Do NOT add backend layers unnecessarily
- Do NOT over-engineer the solution