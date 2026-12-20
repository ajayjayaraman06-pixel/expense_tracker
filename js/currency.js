"use strict";

// Live currency conversion via Frankfurter API

async function applyCurrency(selectedCurrency, persist = true) {
  const currencySelector = document.getElementById("currency-selector");
  const statusEl = document.getElementById("currency-status");
  const targetCurrency = isValidCurrency(selectedCurrency) ? selectedCurrency : "INR";

  if (currencySelector) {
    currencySelector.value = targetCurrency;
  }

  if (targetCurrency === "INR") {
    appState.currency = "INR";
    if (persist) {
      saveCurrencyToStorage("INR");
    }
    if (statusEl) {
      statusEl.textContent = "";
    }
    renderTransactions();
    updateSummaryCards();
    return;
  }

  if (statusEl) {
    statusEl.textContent = "Loading exchange rates...";
  }
  if (currencySelector) {
    currencySelector.disabled = true;
  }

  try {
    const response = await fetch(FRANKFURTER_API_URL);
    if (!response.ok) {
      throw new Error("Exchange API returned status " + response.status);
    }

    const data = await response.json();
    if (!data || !data.rates || typeof data.rates[targetCurrency] !== "number") {
      throw new Error("Invalid exchange rate payload");
    }

    appState.exchangeRates.USD = Number(data.rates.USD);
    appState.exchangeRates.EUR = Number(data.rates.EUR);
    appState.currency = targetCurrency;
    if (persist) {
      saveCurrencyToStorage(targetCurrency);
    }

    if (statusEl) {
      statusEl.textContent =
        "1 INR = " + Number(appState.exchangeRates[targetCurrency]).toFixed(4) + " " + targetCurrency;
    }
  } catch (error) {
    console.error("Currency conversion failed:", error);
    appState.currency = "INR";
    if (currencySelector) {
      currencySelector.value = "INR";
    }
    if (persist) {
      saveCurrencyToStorage("INR");
    }
    if (statusEl) {
      statusEl.textContent = "Unable to fetch exchange rates. Showing INR.";
    }
  } finally {
    if (currencySelector) {
      currencySelector.disabled = false;
    }
    renderTransactions();
    updateSummaryCards();
  }
}

function handleCurrencyChange(event) {
  return applyCurrency(event.target.value, true);
}
