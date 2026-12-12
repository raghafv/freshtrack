# Project architecture rules

- Keep evaluator model weights encrypted in static assets and release the decryption key only after server-side evaluator authorization, because browser-only gates cannot protect downloadable files.
- Keep protected recipe data and private-image reads behind authenticated server functions, because client bundles and durable links bypass access checks.