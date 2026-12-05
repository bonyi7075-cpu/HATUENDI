# Payment integration configuration

The API includes sandbox-capable Safaricom Daraja STK Push and Flutterwave hosted checkout adapters. They remain inactive until provider credentials and public HTTPS callback URLs are configured.

## Daraja sandbox
Configure DARAJA_ENV=sandbox, DARAJA_CONSUMER_KEY, DARAJA_CONSUMER_SECRET, DARAJA_SHORTCODE, DARAJA_PASSKEY and DARAJA_CALLBACK_URL. The callback URL must target /api/v1/payments/webhooks/daraja. A callback is matched to a saved CheckoutRequestID and an STK query is made before the order can be marked paid. Validate callback handling and settlement reconciliation with Safaricom before live operation.

## Flutterwave test mode
Configure FLW_SECRET_KEY, FLW_SECRET_HASH and FLW_REDIRECT_URL. Register /api/v1/payments/webhooks/flutterwave in the Flutterwave dashboard. The verif-hash header is compared in constant time, then the transaction is independently verified against the saved tx_ref, amount and currency.

Use test credentials first. Never commit secrets. A browser redirect never marks an order paid; only a verified provider callback does.

## Currency
Order prices use minor units (100 units per KES or USD major unit). Flutterwave receives major units. Daraja STK Push is restricted to whole KES amounts; amounts not divisible by 100 are rejected for M-Pesa checkout.
