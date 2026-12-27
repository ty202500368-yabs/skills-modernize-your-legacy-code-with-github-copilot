'use strict';

const readline = require('node:readline');
const { stdin, stdout } = require('node:process');

const INITIAL_BALANCE_CENTS = 100000;
const MAX_BALANCE_CENTS = 99999999;

class Account {
  #balanceCents;

  constructor(balanceCents = INITIAL_BALANCE_CENTS) {
    if (!Number.isSafeInteger(balanceCents) || balanceCents < 0 || balanceCents > MAX_BALANCE_CENTS) {
      throw new RangeError('Balance must be between 0.00 and 999999.99.');
    }

    this.#balanceCents = balanceCents;
  }

  get balanceCents() {
    return this.#balanceCents;
  }

  credit(amountCents) {
    validateAmount(amountCents);
    if (amountCents > MAX_BALANCE_CENTS - this.#balanceCents) {
      return false;
    }

    this.#balanceCents += amountCents;
    return true;
  }

  debit(amountCents) {
    validateAmount(amountCents);
    if (amountCents > this.#balanceCents) {
      return false;
    }

    this.#balanceCents -= amountCents;
    return true;
  }
}

function validateAmount(amountCents) {
  if (!Number.isSafeInteger(amountCents) || amountCents < 0 || amountCents > MAX_BALANCE_CENTS) {
    throw new RangeError('Amount must be between 0.00 and 999999.99.');
  }
}

function parseAmount(value) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) {
    return null;
  }

  const wholeUnits = Number(match[1]);
  const fractionalUnits = Number((match[2] || '').padEnd(2, '0'));
  const amountCents = wholeUnits * 100 + fractionalUnits;
  return Number.isSafeInteger(amountCents) && amountCents <= MAX_BALANCE_CENTS
    ? amountCents
    : null;
}

function formatBalance(balanceCents) {
  const wholeUnits = Math.floor(balanceCents / 100);
  const fractionalUnits = balanceCents % 100;
  return `${String(wholeUnits).padStart(6, '0')}.${String(fractionalUnits).padStart(2, '0')}`;
}

async function runApp({ input = stdin, output = stdout } = {}) {
  const terminal = readline.createInterface({ input, output });
  const lines = terminal[Symbol.asyncIterator]();
  const account = new Account();
  let running = true;

  async function prompt(message) {
    output.write(message);
    const { value, done } = await lines.next();
    return done ? null : value.trim();
  }

  try {
    while (running) {
      output.write('--------------------------------\n');
      output.write('Account Management System\n');
      output.write('1. View Balance\n');
      output.write('2. Credit Account\n');
      output.write('3. Debit Account\n');
      output.write('4. Exit\n');
      output.write('--------------------------------\n');

      const choice = await prompt('Enter your choice (1-4): ');
      if (choice === null) {
        break;
      }

      switch (choice) {
        case '1':
          output.write(`Current balance: ${formatBalance(account.balanceCents)}\n`);
          break;
        case '2':
        case '3': {
          const action = choice === '2' ? 'credit' : 'debit';
          const inputAmount = await prompt(`Enter ${action} amount: `);
          if (inputAmount === null) {
            running = false;
            break;
          }

          const amountCents = parseAmount(inputAmount);
          if (amountCents === null) {
            output.write('Invalid amount. Enter a value from 0.00 to 999999.99 with up to 2 decimal places.\n');
            break;
          }

          if (action === 'credit') {
            if (account.credit(amountCents)) {
              output.write(`Amount credited. New balance: ${formatBalance(account.balanceCents)}\n`);
            } else {
              output.write('Credit exceeds maximum balance of 999999.99.\n');
            }
          } else if (account.debit(amountCents)) {
            output.write(`Amount debited. New balance: ${formatBalance(account.balanceCents)}\n`);
          } else {
            output.write('Insufficient funds for this debit.\n');
          }
          break;
        }
        case '4':
          running = false;
          break;
        default:
          output.write('Invalid choice, please select 1-4.\n');
      }
    }

    output.write('Exiting the program. Goodbye!\n');
  } finally {
    terminal.close();
  }
}

if (require.main === module) {
  runApp().catch((error) => {
    console.error('Failed to run the accounting application:', error);
    process.exitCode = 1;
  });
}

module.exports = { Account, formatBalance, parseAmount, runApp };
