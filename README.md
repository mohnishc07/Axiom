# Axiom – Blockchain Certificate Verification

A decentralized app for issuing and verifying academic certificates on Ethereum. Universities mint certificates (with IPFS CID and PDF hash); anyone can verify a certificate by ID, CID, and PDF.

## Tech stack

- **Smart contracts:** Solidity 0.8.25, Truffle
- **Frontend:** React (Create React App), Web3.js
- **Local chain:** Ganache (port 7545) [ yet to connect to the mainnet ]

*Note*: *Ganache is for local testing only. Connect your wallet to any ethereum testnet and deploy the contract the same network for more closer to mainnet experience*

## Features

- **Verify:** Check a certificate by ID, IPFS CID, and PDF upload (no login required).
- **University portal:** Mint single/batch certificates, revoke, view history (Ganache accounts 0–1 or MetaMask).
- **Student portal:** View your certificates (Ganache accounts 2–9 or MetaMask).
- **Wallet toggle:** Switch between Ganache (account list) and MetaMask (bottom-right).

## Prerequisites

- Node.js (e.g. v18+)
- Ganache (GUI or CLI) running on `http://127.0.0.1:7545`
- (Optional) MetaMask with Ganache added as custom network (Chain ID 1337)

## Setup

1. Clone the repo and install dependencies:
ash
   git clone <your-repo-url>
   cd client && npm install && cd ..
   npm install -g truffle   # if not installed


   setup ganache and metamask, create a new network on metamask and enter the network details from ganache.
   To import accounts from ganache to metamask, use import accounts option and enter the private keys

**Note: if using ganache, the first two addresses will be university id by default**
