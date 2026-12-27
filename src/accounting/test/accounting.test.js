'use strict';

const assert = require('node:assert/strict');
const { PassThrough, Writable } = require('node:stream');
const { test } = require('node:test');

const { Account, runApp } = require('../index');

async function runWithInput(input) {
  const inputStream = new PassThrough();
  const outputChunks = [];
  const outputStream = new Writable({
    write(chunk, encoding, callback) {
      outputChunks.push(chunk.toString());
      callback();
    },
  });

  inputStream.end(input);
  await runApp({ input: inputStream, output: outputStream });
  return outputChunks.join('');
}

function countOccurrences(text, value) {
  return text.split(value).length - 1;
}

test('TC-001: displays the initial account balance', async () => {
  const output = await runWithInput('1\n4\n');

  assert.match(output, /Current balance: 001000\.00/);
  assert.match(output, /Exiting the program\. Goodbye!/);
});

test('TC-002: viewing the balance does not change it', async () => {
  const output = await runWithInput('1\n1\n4\n');

  assert.equal(countOccurrences(output, 'Current balance: 001000.00'), 2);
});

test('TC-003: credits the account and retains the updated balance', async () => {
  const output = await runWithInput('2\n25.00\n1\n4\n');

  assert.match(output, /Amount credited\. New balance: 001025\.00/);
  assert.match(output, /Current balance: 001025\.00/);
});

test('TC-004: debits an amount below the available balance', async () => {
  const output = await runWithInput('3\n125.00\n1\n4\n');

  assert.match(output, /Amount debited\. New balance: 000875\.00/);
  assert.match(output, /Current balance: 000875\.00/);
});

test('TC-005: permits a debit equal to the available balance', async () => {
  const output = await runWithInput('3\n1000.00\n1\n4\n');

  assert.match(output, /Amount debited\. New balance: 000000\.00/);
  assert.match(output, /Current balance: 000000\.00/);
});

test('TC-006: rejects an unaffordable debit without changing the balance', async () => {
  const output = await runWithInput('3\n1000.01\n1\n4\n');

  assert.match(output, /Insufficient funds for this debit\./);
  assert.match(output, /Current balance: 001000\.00/);
  assert.doesNotMatch(output, /Amount debited\./);
});

test('TC-007: applies multiple transactions in sequence', async () => {
  const output = await runWithInput('2\n25.00\n3\n10.00\n1\n4\n');

  assert.match(output, /Amount credited\. New balance: 001025\.00/);
  assert.match(output, /Amount debited\. New balance: 001015\.00/);
  assert.match(output, /Current balance: 001015\.00/);
});

test('TC-008: reports an invalid menu choice and continues', async () => {
  const output = await runWithInput('5\n1\n4\n');

  assert.match(output, /Invalid choice, please select 1-4\./);
  assert.equal(countOccurrences(output, 'Account Management System'), 3);
  assert.match(output, /Current balance: 001000\.00/);
});

test('TC-009: exits the application', async () => {
  const output = await runWithInput('4\n');

  assert.match(output, /Exiting the program\. Goodbye!/);
  assert.equal(countOccurrences(output, 'Account Management System'), 1);
});

test('TC-010: starts each application process with the initial balance', async () => {
  const firstProcess = await runWithInput('2\n25.00\n4\n');
  const nextProcess = await runWithInput('1\n4\n');

  assert.match(firstProcess, /Amount credited\. New balance: 001025\.00/);
  assert.match(nextProcess, /Current balance: 001000\.00/);
});

test('TC-011: accepts zero-value transactions without changing the balance', async () => {
  const output = await runWithInput('2\n0.00\n3\n0.00\n1\n4\n');

  assert.match(output, /Amount credited\. New balance: 001000\.00/);
  assert.match(output, /Amount debited\. New balance: 001000\.00/);
  assert.match(output, /Current balance: 001000\.00/);
});

test('TC-012: rejects negative amounts for credit and debit', async () => {
  const creditOutput = await runWithInput('2\n-1.00\n1\n4\n');
  const debitOutput = await runWithInput('3\n-1.00\n1\n4\n');

  assert.match(creditOutput, /Invalid amount\./);
  assert.match(creditOutput, /Current balance: 001000\.00/);
  assert.match(debitOutput, /Invalid amount\./);
  assert.match(debitOutput, /Current balance: 001000\.00/);
});

test('TC-013: prevents a credit from exceeding the balance field capacity', async () => {
  const output = await runWithInput('2\n999000.00\n1\n4\n');

  assert.match(output, /Credit exceeds maximum balance of 999999\.99\./);
  assert.match(output, /Current balance: 001000\.00/);
  assert.doesNotMatch(output, /Amount credited\./);
});

test('TC-014: rejects nonnumeric transaction input without changing the balance', async () => {
  const output = await runWithInput('2\nabc\n1\n4\n');

  assert.match(output, /Invalid amount\./);
  assert.match(output, /Current balance: 001000\.00/);
  assert.doesNotMatch(output, /Amount credited\./);
});

test('Account operations preserve integer-cent balances and reject invalid mutations', () => {
  const account = new Account();

  assert.equal(account.credit(2500), true);
  assert.equal(account.debit(1000), true);
  assert.equal(account.balanceCents, 101500);
  assert.throws(() => account.credit(-1), RangeError);
  assert.throws(() => account.debit(1.5), RangeError);
  assert.equal(account.balanceCents, 101500);
});
