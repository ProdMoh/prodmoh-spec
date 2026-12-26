# ProdMoh Spec: Team invitations

- **Approval:** Approved by the product owner, 2026-12-01
- **Revision:** 3

## Problem and goals

Admins invite teammates but cannot tell whether the email arrived, so new teams stall before they start.

Raise the share of new teams that become active in their first week.

## Customer evidence

- "I invited my team, but nobody received the email." (made-up quote for this example)

## Out of scope

- Bulk invitations
- Changes to billing or seat limits

## Requirements

- **FR-001:** Show whether each invitation is pending, delivered or failed
- **FR-002:** Let an admin resend a failed invitation
  - Resending keeps the original role
- **FR-003:** Record who resent an invitation and when

## Acceptance criteria

- **FR-001:** Given an invitation the email provider rejected, when an admin opens the list, then its status is Failed
- **FR-002:** Given a failed invitation, when an admin selects Resend, then one new email is sent
- **FR-002:** Given a member without admin rights, when they open the list, then they cannot resend
- **FR-003:** Given a resent invitation, when an admin views its history, then it shows who resent it and the time

## Quality requirements

- **NFR-001:** The list loads within 2 seconds for 500 invitations

## Guardrails and checks

- Do not write full email addresses to logs

## Assumptions, dependencies and risks

- Delivery status depends on the email provider's webhook

## Success metrics

- Share of invited teammates who join within 7 days

## Open questions

- How many times can one invitation be resent? The product owner will decide.

## Company guidelines

- Use components from the design system. Do not create new button or table styles
- Send email through the notifications service, never directly from the page
- Ask before adding a new dependency
