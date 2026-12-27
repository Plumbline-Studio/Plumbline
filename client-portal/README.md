# The clients' address (clients.plumblinestudio.dev)

This folder holds an address, not a site. It is deployed to the Vercel project `plumbline-clients`, and
`vercel.json` passes visitors on to the client rooms, which live in the `plumbline-dashboard` repository
(`app/room`). Every client signs in at `/` and lands in their own room.

Links to the old portal pages (`/p/...` and `/board`) lead to the same client's room. The old pages are in this
folder's history, up to commit `bb11089`. What clients wrote there was copied into the rooms, and the originals
are still in Supabase.

## Deploying

From the repository root's `client-portal` folder, on `main`, to the Vercel project `plumbline-clients`, team
`plumblinestudio`, once Kyle has said yes. The favicon keeps the folder from being empty.
