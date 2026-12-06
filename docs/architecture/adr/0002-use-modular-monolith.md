# ADR 0002: Use a Modular Monolith

## Decision

Organize the backend by business capability in one deployable API.

## Reason

The expected scope does not justify microservices or CQRS. Module boundaries preserve the option to split later.
