# Store - Product Brief

**Version:** 0.1  
**Date:** 2026-11-23  
**Owner:** Muhammed Rameez  
**Status:** Approved

## Problem

Our inspection-service operations depend on equipment and consumables that must be issued to technicians, used at oil-and-gas plant sites, and returned safely to the store.

Today, this process is managed manually through paper records and Excel. This creates several operational risks:

- It is difficult to know which technician currently holds a specific equipment item.
- Equipment can be issued, returned, damaged, lost, or transferred without a reliable history.
- Consumable stock levels can become inaccurate.
- Storekeepers spend time manually updating spreadsheets and reconciling physical stock.
- There is no dependable audit trail for stock movements, custody changes, damage, loss, or adjustments.
- Managers cannot easily see stock availability, issued equipment, overdue returns, or consumption trends.
- Important operational knowledge depends on individual memory and manual processes.

The current approach works only when people are disciplined and available. It does not scale reliably as the number of technicians, equipment items, consumables, jobs, and inspection sites grows.

## Product vision

**Store** will be a simple, reliable internal platform for managing inspection equipment, consumables, technicians, stores, stock movements, and equipment custody.

It will replace manual paper and Excel-based tracking with a single source of truth for:

- What equipment and consumables we own.
- Where each item is located.
- Who currently holds each serialized equipment item.
- What was issued, returned, consumed, damaged, lost, or adjusted.
- Which inspection job or purpose an issue was linked to.
- What stock is available, low, damaged, or unavailable.

The platform should make daily store operations faster and more accountable without adding unnecessary complexity.

## Target users

| User                          | Primary need                                                              |
| ----------------------------- | ------------------------------------------------------------------------- |
| Storekeeper                   | Issue, receive, return, transfer, and reconcile equipment and consumables |
| Technician                    | See assigned equipment, acknowledge receipt, and return items             |
| Supervisor / Manager          | Monitor stock, custody, shortages, and operational status                 |
| Administrator                 | Manage users, roles, reference data, and system configuration             |
| Future: Finance / Procurement | Understand consumption, shortages, and purchasing needs                   |

## Core outcome

A storekeeper can issue equipment or consumables to a technician, and the system will reliably record:

- What was issued.
- Who received it.
- When it was issued.
- Why it was issued, such as an inspection job or general use.
- Where the item is now.
- What was returned.
- What remains with the technician.
- Whether the item was returned in good condition, damaged, lost, or needs repair.

For serialized equipment, the system must maintain a clear chain of custody.

For consumables, the system must maintain accurate quantity and movement history.

## First release scope

The first release should focus on the minimum workflow needed to replace paper and Excel for daily store operations.

### In scope

- User login and role-based access.
- Item catalog for equipment types and consumables.
- Equipment registry with serial number, status, and current custodian.
- Stores and storage locations.
- Issue serialized equipment to a technician.
- Return serialized equipment from a technician.
- Issue consumables by quantity.
- Return unused consumables.
- Record consumable usage or consumption.
- Stock movement ledger for every inventory change.
- Current stock view by store and item.
- Technician custody view: items currently held by each technician.
- Damage, loss, and stock adjustment recording.
- Basic audit trail.
- CSV import/export for initial data migration and reporting.
- Basic dashboard for storekeepers and managers.

### Out of scope for first release

The following features are intentionally excluded from the first release:

- Full accounting or financial integration.
- Procurement and supplier management.
- Purchase orders and approvals.
- Payroll or HR features.
- Calibration management.
- Preventive maintenance scheduling.
- Mobile native application.
- Offline-first field usage.
- Client portal.
- Multi-company or multi-tenant support.
- Advanced reporting and business intelligence.
- Barcode or QR-code scanning.
- Automated notifications.
- Integration with inspection-reporting systems.

These may be added later only when there is a validated operational need.

## Key user journeys

### Technician receives equipment

1. Storekeeper searches for an available equipment item.
2. Storekeeper selects the technician and, where applicable, the inspection job.
3. Storekeeper confirms the issue.
4. The system records custody, updates equipment status, and creates a stock movement.
5. The technician sees the item in their assigned equipment list.
6. The technician acknowledges receipt.

### Technician returns equipment

1. Technician returns the equipment to the storekeeper.
2. Storekeeper records the return and inspects the item condition.
3. The system closes the custody record.
4. The system creates a return stock movement.
5. The equipment becomes available again, unless it is damaged, lost, or requires repair.

### Consumable is issued and used

1. Storekeeper issues a quantity of a consumable to a technician.
2. The system reduces available store stock and records the movement.
3. The technician uses some or all of the consumable during a job.
4. The technician or storekeeper records usage and returns any unused quantity.
5. The system records consumption and updates stock accordingly.

### Stock adjustment

1. Storekeeper identifies a discrepancy during physical stock count.
2. Storekeeper records an adjustment with a reason.
3. The system creates an adjustment movement and updates the stock balance.
4. The action is recorded in the audit trail.

## Business rules

The following rules are initial assumptions and must be validated with storekeepers, technicians, and managers.

- A serialized equipment item can have only one active custody record at a time.
- A serialized equipment item cannot be issued if it is already issued, damaged, lost, retired, or otherwise unavailable.
- Every issue must be linked to an inspection job, maintenance task, or explicit reason.
- Every stock change must be recorded as a stock movement.
- Stock quantity must never become negative.
- A technician can return only equipment currently assigned to them.
- A return must record the equipment condition.
- Damaged, lost, or retired equipment must not automatically become available for issue.
- Stock adjustments must include a reason and be recorded in the audit trail.
- Users must only be able to perform actions permitted by their role.
- Historical custody and movement records must not be deleted.

## Success measures

The first release will be successful if it:

- Replaces manual issue and return records for a pilot group of technicians.
- Provides a reliable answer to “who currently has this equipment item?”
- Provides a reliable answer to “how much of this consumable is available?”
- Records every issue, return, consumption, adjustment, and status change.
- Reduces time spent manually updating Excel.
- Reduces disputes or uncertainty about equipment custody.
- Is used by storekeepers and technicians without requiring constant support from the developer.

Initial success indicators:

- At least 80% of equipment issue and return events are recorded in Store during the pilot period.
- Storekeepers can reconcile physical stock with system stock with fewer unexplained discrepancies.
- Technicians can see their assigned equipment without contacting the store.
- Managers can view stock and custody status without requesting an Excel export.
- No critical data-integrity incidents occur during the pilot.

## Constraints

- The system is being built by one developer.
- The company wants a fast, low-cost initial solution.
- The system must run on the company’s existing on-premises infrastructure.
- Internet availability at inspection sites may be unreliable.
- Users may have limited technical familiarity with new software.
- Existing data may be incomplete, inconsistent, or stored in multiple Excel files.
- The system must be extensible because future requirements are not fully known.

## Risks and mitigations

| Risk                                   | Impact                           | Mitigation                                                                         |
| -------------------------------------- | -------------------------------- | ---------------------------------------------------------------------------------- |
| Users continue using paper or Excel    | Low adoption                     | Start with a small pilot and make the core workflow faster than the manual process |
| Data migration is inaccurate           | Incorrect stock and custody data | Clean and validate data before migration; reconcile physical stock first           |
| Technicians do not acknowledge receipt | Weak accountability              | Make acknowledgement simple and require it for issue completion                    |
| Stock rules are unclear                | Incorrect inventory records      | Interview storekeepers and validate rules before implementation                    |
| Requirements change frequently         | Rework and delays                | Use small releases, modular architecture, and explicit scope boundaries            |
| Solo-developer bottleneck              | Slow support and delivery        | Keep the system simple, automated, observable, and well documented                 |
| Production server issues               | Business disruption              | Use backups, monitoring, rollback process, and a tested restore procedure          |

## Assumptions

- Each serialized equipment item needs individual tracking.
- Consumables can initially be tracked by quantity, with optional batch and expiry tracking later.
- A technician may hold equipment for a job, but custody must always be recorded.
- The storekeeper is primarily responsible for issuing, receiving, and reconciling inventory.
- Managers need visibility but do not need to perform every store operation.
- The first release will be used internally by company staff only.

## Open questions

- Can a technician hold equipment overnight or between jobs?
- Who approves stock write-offs, damage, loss, and adjustments?
- Are calibration certificates required before equipment can be issued?
- Should damaged equipment remain assigned to the technician until repaired?
- How should partial consumable returns be recorded?
- What happens when an inspection job is cancelled after equipment has been issued?
- Should equipment be assigned to a specific technician, vehicle, site, or store?
- Which existing Excel fields and paper records must be migrated?
- What reports are required immediately after the first release?
- What is the expected number of technicians, equipment items, consumables, stores, and monthly transactions?

## Amendments

**2026-12-06** (owner decisions). These override the sections above where they conflict:

- The company holds radioactive sources, overseen by a regulation team. Source tracking is planned as its own phase.
- Equipment that needs calibration cannot be issued without valid calibration. A minimal calibration record and an issue gate move into scope. Full calibration management (scheduling, vendors) stays out.
- Consumables need batch and expiry tracking from the start, not later.

See `docs/product/roadmap.md`.

## Guiding principles

- Start with the smallest workflow that delivers real operational value.
- Make equipment custody and stock movement history reliable from the beginning.
- Keep the first release simple, usable, and deployable.
- Avoid speculative features until real users validate the need.
- Use PostgreSQL and a modular backend architecture to support future growth.
- Make every critical inventory action auditable.
- Prefer clear business rules over hidden assumptions.
- Design for a solo developer to operate and maintain confidently.
