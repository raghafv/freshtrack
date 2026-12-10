# Project architecture rules

- Keep evaluator model weights encrypted in static assets and release the decryption key only after server-side evaluator authorization, because browser-only gates cannot protect downloadable files.