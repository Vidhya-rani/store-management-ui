# Railway frontend deployment

This folder contains the React frontend and a Docker-based Railway deployment setup.

The Nginx server serves the built app and forwards `/api/*` to the backend over Railway private networking. Keep the frontend and backend in the same Railway project and environment. The proxy target expects the backend service name `store-management-system` and port `8080`.

## Deploy

1. Put this folder in a private GitHub repository.
2. In the existing Railway project, add a service from that repository in the `production` environment.
3. Railway detects the `Dockerfile` and builds the React app, then serves it on Railway's `PORT`.
4. Generate a public domain for the frontend service and open that domain to use the app.

The frontend keeps its `/api` requests on the same public origin. Nginx forwards them to the backend, so the app's session cookie remains associated with the frontend domain.
