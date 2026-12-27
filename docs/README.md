# COBOL Account Management System

This directory documents the COBOL account-management example in `src/cobol`.
The program maintains one account balance; it does not store student names,
IDs, or separate balances for multiple students.

## COBOL programs

| File | Purpose |
| --- | --- |
| [`main.cob`](../src/cobol/main.cob) | Runs the interactive menu, accepts a choice, and dispatches balance viewing, credit, and debit requests to `Operations`. It exits when the user selects option 4. |
| [`operations.cob`](../src/cobol/operations.cob) | Implements the account actions. It reads the balance before displaying it or changing it, prompts for a credit/debit amount, and reports the result. |
| [`data.cob`](../src/cobol/data.cob) | Holds the account balance in `STORAGE-BALANCE` and provides `READ` and `WRITE` operations through its linkage parameters. |

## Student-account business rules

- The account starts with a balance of **1000.00** (`STORAGE-BALANCE` in
  `data.cob`).
- **View balance** reads the stored balance and displays it without changing
  it.
- **Credit** adds the entered amount to the balance and writes the result back.
- **Debit** is allowed when the balance is greater than or equal to the
  entered amount. Otherwise, the program displays an insufficient-funds
  message and leaves the balance unchanged.
- The balance and transaction amount are represented as numeric fields with
  six integer digits and two decimal places (`PIC 9(6)V99`).
- The example has a single in-memory balance. It does not associate an account
  with a student or save data to a file or database.
- The code does not explicitly validate that entered amounts are positive or
  fit the balance field. Those cases are not defined as supported business
  rules by this example.

## Application data flow

```mermaid
sequenceDiagram
    actor User
    participant Main as MainProgram
    participant Ops as Operations
    participant Data as DataProgram

    loop Until the user selects Exit
        Main->>User: Display menu
        User->>Main: Enter choice
        alt Choice 1: View balance
            Main->>Ops: TOTAL
            Ops->>Data: READ
            Data-->>Ops: Current balance
            Ops-->>User: Display balance
        else Choice 2: Credit account
            Main->>Ops: CREDIT
            Ops->>User: Prompt for credit amount
            User-->>Ops: Enter amount
            Ops->>Data: READ
            Data-->>Ops: Current balance
            Ops->>Ops: Add amount to balance
            Ops->>Data: WRITE updated balance
            Data-->>Ops: Return from WRITE
            Ops-->>User: Display new balance
        else Choice 3: Debit account
            Main->>Ops: DEBIT
            Ops->>User: Prompt for debit amount
            User-->>Ops: Enter amount
            Ops->>Data: READ
            Data-->>Ops: Current balance
            alt Balance is enough
                Ops->>Ops: Subtract amount from balance
                Ops->>Data: WRITE updated balance
                Data-->>Ops: Return from WRITE
                Ops-->>User: Display new balance
            else Insufficient funds
                Ops-->>User: Display insufficient-funds message
            end
        else Choice 4: Exit
            Main->>Main: Stop menu loop
        else Invalid choice
            Main-->>User: Display invalid-choice message
        end
    end
    Main-->>User: Display goodbye message
```
