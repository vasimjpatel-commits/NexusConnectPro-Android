# Nexus Connect Pro — Runpod Pod backend (staging)

This is a separate Node.js signaling service. It does not modify the Android application or the repository root Dockerfile/handler.

## What it provides

- `GET /` — service metadata
- `GET /health` — health check
- `/peerjs` — PeerJS signaling endpoint for WebRTC connection setup

PeerJS signaling does not carry the actual peer-to-peer media stream. WebRTC connectivity may still require a separately configured TURN relay for networks where direct peer connections fail.

## Build locally

From the repository root:

```sh
docker build -t nexus-connect-pro-backend:staging ./backend
docker run --rm -p 3000:3000 \
  -e PEERJS_KEY="$(openssl rand -hex 32)" \
  nexus-connect-pro-backend:staging
```

Then check `http://localhost:3000/health`.

## Runpod Pod configuration

1. Publish the image to a container registry accessible by Runpod.
2. Create a CPU Pod using that image; this service does not require a GPU.
3. Set the container start command to the image default.
4. Expose HTTP port `3000`.
5. Set `PEERJS_KEY` as a Pod environment variable using a randomly generated value of at least 24 characters. Do not commit the value to Git.
6. Wait for the Pod to finish starting, then test `https://<POD_ID>-3000.proxy.runpod.net/health`.

The Runpod HTTP proxy URL is publicly reachable and does not add application authentication. The health route returns only service status. Do not put private user data or credentials in health responses.

## Client integration is intentionally not enabled yet

The current Android WebView app calls `new Peer(myPeerId)`, which uses PeerJS's default signaling service. To use this service, a separately reviewed client change must configure PeerJS with the Pod hostname, `path: "/peerjs"`, `secure: true`, and the matching PeerJS key. A key embedded in a client app can be extracted; it is not user authentication. Do not treat it as a security boundary.

The Android app and `main` branch are intentionally unchanged in this staging work.

## Operational notes

- Keep the Pod running while the signaling service is needed; Pod compute/storage charges may continue while it is running.
- Configure a TURN service separately for robust WebRTC connectivity across restrictive NATs.
- Use HTTPS for public client connections.
- This is a signaling/health MVP, not a complete chat database, identity, OTP, JWT, or message-persistence backend.
