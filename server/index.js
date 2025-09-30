const express = require("express");
const app = express();
const cors = require("cors");
const port = 3042;
const keccak256 = require("ethereum-cryptography/keccak.js").keccak256;
const secp256k1 = require("ethereum-cryptography/secp256k1").secp256k1;
const { bytesToUtf8 } = require("ethereum-cryptography/utils.js");

app.use(cors());
app.use(express.json());

const balances = {
  "03b71cd02c48d2530d5fd8ae6256147dd2f7ee9acbffc5e20f815c5e2ea0e05b7b": 100,
  "03268fa908221f31388062cc679cb2ba9a3ad815536b18ad7c8f7d7cad9ffb3f00": 50,
  "0225f384b554562f650f2ef88d1ef5fbc74737b6faf96ab75010d8fb89ce4934c4": 75,
};

app.get("/balance/:address", (req, res) => {
  const { address } = req.params;
  const balance = balances[address] || 0;
  res.send({ balance });
});

app.post("/send", (req, res) => {
  const transaction = req.body;
  console.log("Received transaction:", transaction);
  
  const { sender, recipient, amount, hexSign } = transaction;

  try {
    // Воссоздаем данные транзакции для верификации
    const transactionData = {
      sender: sender,
      amount: parseInt(amount),
      recipient: recipient
    };
    
    // Создаем хеш точно так же как на фронтенде
    const transactionString = JSON.stringify(transactionData);
    const transactionBytes = new TextEncoder().encode(transactionString);
    const transactionHash = keccak256(transactionBytes);
    
    // Верифицируем подпись
    const isSigned = secp256k1.verify(hexSign, transactionHash, sender);
    console.log("Is signed: ", isSigned);
    
    if (isSigned) {
      setInitialBalance(sender);
      setInitialBalance(recipient);
    
      if (balances[sender] < amount) {
        res.status(400).send({ message: "Not enough funds!" });
      } else {
        balances[sender] -= amount;
        balances[recipient] += amount;
        res.send({ balance: balances[sender] });
      }
    } else {
      res.status(400).send({ message: "Invalid signature!" });
    }
  } catch (error) {
    console.error("Error processing transaction:", error);
    res.status(400).send({ message: "Error processing transaction" });
  }
});

app.listen(port, () => {
  console.log(`Listening on port ${port}!`);
});

function setInitialBalance(address) {
  if (!balances[address]) {
    balances[address] = 0;
  }
}