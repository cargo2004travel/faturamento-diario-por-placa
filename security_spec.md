# Security Specification & Threat Model
## Faturamento Diário por Placa

This document defines the data validation invariants, adversarial test scenarios (the "Dirty Dozen"), and the security rule structure for our vehicle plate daily billing collection (`/billing_entries/{entryId}`).

---

## 1. Data Invariants

1. **Owner Isolation (Identity)**: A billing entry can only be created, read, updated, or deleted by its creator (`createdBy == request.auth.uid`). No cross-user reads or writes are allowed.
2. **Plate Format Integrity**: The `plate` field must be a non-empty string.
3. **Strict Range limits on Amount**: The `amount` field must be a number greater than or equal to `0.0` and no larger than `1000000.0` (safety limit).
4. **Valid ISO Date**: The `date` field must be a valid string format matching format `YYYY-MM-DD` (e.g. `10` characters) to prevent database pollution.
5. **Timestamp Temporal Integrity**: `createdAt` must match `request.time` exactly upon creation, and `updatedAt` must match `request.time` exactly upon creation or modification.
6. **Immutable Fields**: The `createdBy` and `createdAt` fields must never be changed after creation.
7. **Size Hardening**: Description must be bounded in size to prevent Denial of Wallet resources (e.g., maximum 500 characters).

---

## 2. The "Dirty Dozen" Threat Payloads

Here are the 12 payloads representing malicious writes that the Firebase security rules must intercept and deny:

### T1: Identity Spoofing (Create for Another User)
* **Goal**: Write an entry under another user's UID to spy on or pollute their data.
* **Payload**:
  ```json
  {
    "plate": "EUF9G29",
    "date": "2026-06-08",
    "amount": 1500,
    "createdBy": "attacker_user_123"
  }
  ```
  * *Auth state*: Signed in as `legitimate_user_456`.
  * *Result*: **DENIED** (UID mismatch on `createdBy`).

### T2: Privilege Escalation (Post-Creation Ownership Hijack)
* **Goal**: Update an existing record and change ownership to an attacker.
* **Payload**:
  ```json
  {
    "createdBy": "attacker_user_123"
  }
  ```
  * *Auth state*: Signed in as `legitimate_user_456`.
  * *Result*: **DENIED** (modifying immutable field `createdBy`).

### T3: Temporal Tampering (Forging Creation Date)
* **Goal**: Manually set `createdAt` in the past to alter balance sheet records.
* **Payload**:
  ```json
  {
    "plate": "EUF9G29",
    "date": "2026-06-08",
    "amount": 500,
    "createdBy": "legitimate_user_456",
    "createdAt": "2010-01-01T00:00:00Z"
  }
  ```
  * *Auth state*: Signed in as `legitimate_user_456`.
  * *Result*: **DENIED** (forged timestamp; `createdAt` must equal `request.time`).

### T4: Negative Financial Poisoning
* **Goal**: Set a negative transaction value to siphon off totals.
* **Payload**:
  ```json
  {
    "plate": "EUF9G29",
    "date": "2026-06-08",
    "amount": -5000,
    "createdBy": "legitimate_user_456"
  }
  ```
  * *Result*: **DENIED** (amount must be >= 0.0).

### T5: Gigabyte Denials (Wallet Exhaustion Attack)
* **Goal**: Save extremely large descriptions to blow up Firestore storage fees.
* **Payload**:
  ```json
  {
    "plate": "EUF9G29",
    "date": "2026-06-08",
    "amount": 250,
    "createdBy": "legitimate_user_456",
    "description": "[...10MB string...]"
  }
  ```
  * *Result*: **DENIED** (description size limit exceeded).

### T6: Unauthenticated Insertion (Vandalism)
* **Goal**: Create entries without logging in.
* **Payload**:
  ```json
  {
    "plate": "EUF9G29",
    "date": "2026-06-08",
    "amount": 100,
    "createdBy": "anonymous"
  }
  ```
  * *Auth state*: Null.
  * *Result*: **DENIED** (request.auth is null).

### T7: Plate ID Junk Poisoning
* **Goal**: Intercept and insert entries with nonsensical values instead of correct plates.
* **Payload**:
  ```json
  {
    "plate": "1234567891011121314151617181920",
    "date": "2026-06-08",
    "amount": 10,
    "createdBy": "legitimate_user_456"
  }
  ```
  * *Result*: **DENIED** (plate size or format validation fails).

### T8: Date Format Hijack
* **Goal**: Upload random strings like "yesterday" to corrupt range-filtering queries.
* **Payload**:
  ```json
  {
    "plate": "EUF9G29",
    "date": "COMPUTADOR_QUEBRADO",
    "amount": 200,
    "createdBy": "legitimate_user_456"
  }
  ```
  * *Result*: **DENIED** (date format validation fails).

### T9: Ghost Field Injection (Shadow Update)
* **Goal**: Insert a secret status or flag to escalate a record's authority.
* **Payload**:
  ```json
  {
    "plate": "EUF9G29",
    "date": "2026-06-08",
    "amount": 200,
    "createdBy": "legitimate_user_456",
    "isAuditedBySystem": true
  }
  ```
  * *Result*: **DENIED** (keys size audit fails / phantom field rejected).

### T10: Corrupting Floating Types
* **Goal**: Write non-numeric type into financial ledger.
* **Payload**:
  ```json
  {
    "plate": "EUF9G29",
    "date": "2026-06-08",
    "amount": "DUZENTOS REAIS",
    "createdBy": "legitimate_user_456"
  }
  ```
  * *Result*: **DENIED** (amount must be a number).

### T11: Cross-User Snooping (List Scraping)
* **Goal**: Query all listings in `/billing_entries` to inspect other drivers' earnings.
* **Request**: `db.collection('billing_entries').get()` (without createdBy filter).
* *Result*: **DENIED** (Pillar 8: security rules require checking direct ownership on the resource data).

### T12: Orphan Document Creation
* **Goal**: Inject an entry with a corrupted invalid plate ID outside of the system limits.
* **Payload**:
  ```json
  {
    "plate": "",
    "date": "2026-06-08",
    "amount": 1500,
    "createdBy": "legitimate_user_456"
  }
  ```
  * *Result*: **DENIED** (plate size must be non-empty).
