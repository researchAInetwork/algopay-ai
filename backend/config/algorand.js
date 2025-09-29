const algosdk = require('algosdk');
require('dotenv').config();

// Algorand configuration
const ALGORAND_CONFIG = {
  server: process.env.ALGORAND_SERVER || 'https://testnet-api.algonode.cloud',
  indexer: process.env.ALGORAND_INDEXER || 'https://testnet-idx.algonode.cloud',
  port: process.env.ALGORAND_PORT || '',
  token: process.env.ALGORAND_TOKEN || '',
  network: process.env.ALGORAND_NETWORK || 'testnet'
};

// Initialize Algorand client
const algodClient = new algosdk.Algodv2(
  ALGORAND_CONFIG.token,
  ALGORAND_CONFIG.server,
  ALGORAND_CONFIG.port
);

// Initialize Indexer client
const indexerClient = new algosdk.Indexer(
  ALGORAND_CONFIG.token,
  ALGORAND_CONFIG.indexer,
  ALGORAND_CONFIG.port
);

// USDC ASA ID (Testnet)
const USDC_ASA_ID = process.env.USDC_ASA_ID || 10458941;

module.exports = {
  algodClient,
  indexerClient,
  USDC_ASA_ID,
  ALGORAND_CONFIG
};