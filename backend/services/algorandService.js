const algosdk = require('algosdk');
const { algodClient, indexerClient, USDC_ASA_ID } = require('../config/algorand');
const logger = require('./logger');

class AlgorandService {
  constructor() {
    // Treasury account for minting/burning (should be loaded from secure storage)
    this.treasuryMnemonic = process.env.TREASURY_MNEMONIC;
    this.treasuryAccount = this.treasuryMnemonic ? 
      algosdk.mnemonicToSecretKey(this.treasuryMnemonic) : null;
  }

  /**
   * Create a new Algorand wallet for a user
   * @returns {Object} Wallet details
   */
  createWallet() {
    try {
      const account = algosdk.generateAccount();
      
      return {
        success: true,
        data: {
          address: account.addr,
          mnemonic: algosdk.secretKeyToMnemonic(account.sk)
        }
      };
    } catch (error) {
      logger.error('Error creating wallet:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get wallet balance
   * @param {string} address - Wallet address
   * @returns {Promise<Object>} Balance information
   */
  async getWalletBalance(address) {
    try {
      const accountInfo = await algodClient.accountInformation(address).do();
      
      let usdcBalance = 0;
      
      // Find USDC ASA balance
      if (accountInfo.assets) {
        const usdcAsset = accountInfo.assets.find(asset => asset['asset-id'] === USDC_ASA_ID);
        if (usdcAsset) {
          usdcBalance = usdcAsset.amount / 1000000; // Convert from micro-units
        }
      }

      return {
        success: true,
        data: {
          address: address,
          algoBalance: accountInfo.amount / 1000000, // Convert from micro-ALGOs
          usdcBalance: usdcBalance,
          assets: accountInfo.assets || []
        }
      };
    } catch (error) {
      logger.error('Error getting wallet balance:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Opt-in to USDC ASA
   * @param {string} userMnemonic - User's wallet mnemonic
   * @returns {Promise<Object>} Transaction result
   */
  async optInToUSDC(userMnemonic) {
    try {
      const userAccount = algosdk.mnemonicToSecretKey(userMnemonic);
      const suggestedParams = await algodClient.getTransactionParams().do();

      const optInTxn = algosdk.makeAssetTransferTxnWithSuggestedParamsFromObject({
        from: userAccount.addr,
        to: userAccount.addr,
        amount: 0,
        assetIndex: USDC_ASA_ID,
        suggestedParams: suggestedParams
      });

      const signedTxn = optInTxn.signTxn(userAccount.sk);
      const txId = optInTxn.txID().toString();

      await algodClient.sendRawTransaction(signedTxn).do();
      await this.waitForConfirmation(txId);

      logger.info(`User ${userAccount.addr} opted in to USDC ASA`);

      return {
        success: true,
        data: {
          txId: txId,
          address: userAccount.addr
        }
      };
    } catch (error) {
      logger.error('Error opting in to USDC:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Mint USDC tokens to user's wallet
   * @param {string} userAddress - User's wallet address
   * @param {number} amount - Amount to mint
   * @returns {Promise<Object>} Transaction result
   */
  async mintTokens(userAddress, amount) {
    try {
      if (!this.treasuryAccount) {
        throw new Error('Treasury account not configured');
      }

      const suggestedParams = await algodClient.getTransactionParams().do();
      const amountInMicroUnits = Math.round(amount * 1000000); // Convert to micro-units

      const mintTxn = algosdk.makeAssetTransferTxnWithSuggestedParamsFromObject({
        from: this.treasuryAccount.addr,
        to: userAddress,
        amount: amountInMicroUnits,
        assetIndex: USDC_ASA_ID,
        suggestedParams: suggestedParams
      });

      const signedTxn = mintTxn.signTxn(this.treasuryAccount.sk);
      const txId = mintTxn.txID().toString();

      await algodClient.sendRawTransaction(signedTxn).do();
      await this.waitForConfirmation(txId);

      logger.info(`Minted ${amount} USDC to ${userAddress}`);

      return {
        success: true,
        data: {
          txId: txId,
          amount: amount,
          recipient: userAddress
        }
      };
    } catch (error) {
      logger.error('Error minting tokens:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Burn USDC tokens from user's wallet
   * @param {string} userAddress - User's wallet address
   * @param {number} amount - Amount to burn
   * @returns {Promise<Object>} Transaction result
   */
  async burnTokens(userAddress, amount) {
    try {
      if (!this.treasuryAccount) {
        throw new Error('Treasury account not configured');
      }

      // This would require the user's signature in a real implementation
      // For now, we'll simulate burning by transferring back to treasury
      const suggestedParams = await algodClient.getTransactionParams().do();
      const amountInMicroUnits = Math.round(amount * 1000000); // Convert to micro-units

      // In a real implementation, this would be signed by the user
      const burnTxn = algosdk.makeAssetTransferTxnWithSuggestedParamsFromObject({
        from: userAddress,
        to: this.treasuryAccount.addr,
        amount: amountInMicroUnits,
        assetIndex: USDC_ASA_ID,
        suggestedParams: suggestedParams
      });

      // Note: In production, this would need to be signed by the user
      // For demo purposes, we'll simulate the burn
      const txId = burnTxn.txID().toString();

      logger.info(`Simulated burn of ${amount} USDC from ${userAddress}`);

      return {
        success: true,
        data: {
          txId: txId,
          amount: amount,
          from: userAddress
        }
      };
    } catch (error) {
      logger.error('Error burning tokens:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Send USDC between wallets
   * @param {string} fromMnemonic - Sender's mnemonic
   * @param {string} toAddress - Recipient's address
   * @param {number} amount - Amount to send
   * @returns {Promise<Object>} Transaction result
   */
  async sendUSDC(fromMnemonic, toAddress, amount) {
    try {
      const fromAccount = algosdk.mnemonicToSecretKey(fromMnemonic);
      const suggestedParams = await algodClient.getTransactionParams().do();
      const amountInMicroUnits = Math.round(amount * 1000000); // Convert to micro-units

      const transferTxn = algosdk.makeAssetTransferTxnWithSuggestedParamsFromObject({
        from: fromAccount.addr,
        to: toAddress,
        amount: amountInMicroUnits,
        assetIndex: USDC_ASA_ID,
        suggestedParams: suggestedParams
      });

      const signedTxn = transferTxn.signTxn(fromAccount.sk);
      const txId = transferTxn.txID().toString();

      await algodClient.sendRawTransaction(signedTxn).do();
      await this.waitForConfirmation(txId);

      logger.info(`Sent ${amount} USDC from ${fromAccount.addr} to ${toAddress}`);

      return {
        success: true,
        data: {
          txId: txId,
          amount: amount,
          from: fromAccount.addr,
          to: toAddress
        }
      };
    } catch (error) {
      logger.error('Error sending USDC:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get transaction history for an address
   * @param {string} address - Wallet address
   * @param {number} limit - Number of transactions to fetch
   * @returns {Promise<Object>} Transaction history
   */
  async getTransactionHistory(address, limit = 50) {
    try {
      const response = await indexerClient
        .lookupAccountTransactions(address)
        .limit(limit)
        .do();

      const transactions = response.transactions.map(tx => ({
        id: tx.id,
        type: tx['tx-type'],
        amount: tx['asset-transfer-transaction'] ? 
          tx['asset-transfer-transaction'].amount / 1000000 : 
          tx['payment-transaction']?.amount / 1000000,
        sender: tx.sender,
        receiver: tx['asset-transfer-transaction']?.receiver || 
                 tx['payment-transaction']?.receiver,
        timestamp: tx['round-time'],
        confirmed: tx['confirmed-round'],
        fee: tx.fee / 1000000
      }));

      return {
        success: true,
        data: {
          transactions: transactions,
          total: response.transactions.length
        }
      };
    } catch (error) {
      logger.error('Error getting transaction history:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Wait for transaction confirmation
   * @param {string} txId - Transaction ID
   * @param {number} timeout - Timeout in seconds
   * @returns {Promise<Object>} Confirmation result
   */
  async waitForConfirmation(txId, timeout = 30) {
    const startTime = Date.now();
    
    while (Date.now() - startTime < timeout * 1000) {
      try {
        const pendingInfo = await algodClient.pendingTransactionInformation(txId).do();
        
        if (pendingInfo['confirmed-round'] !== null && pendingInfo['confirmed-round'] > 0) {
          return {
            success: true,
            confirmedRound: pendingInfo['confirmed-round']
          };
        }
        
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        logger.error('Error waiting for confirmation:', error);
        throw error;
      }
    }
    
    throw new Error('Transaction confirmation timeout');
  }
}

module.exports = new AlgorandService();