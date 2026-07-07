# first-kubernetes 🚀

A small Node.js API project I'm using to learn **Docker** and **Kubernetes** from scratch — going from local dev, to a container, to a multi-replica deployment on a cluster.

This repo is a personal learning sandbox, so the README doubles as my own notes.

---

## 📁 Project Structure

```
first-kubernetes/
├── index.js                # Simple Express API
├── package.json
├── package-lock.json
├── .env                     # Local environment variables
├── .gitignore
├── .dockerignore
├── Dockerfile                # Production image build
├── docker-compose.yaml       # Local dev environment
├── deploy.sh                 # Build → push → deploy script
└── k8s/
    ├── deployment.yaml       # Kubernetes Deployment manifest
    └── services.yaml         # Kubernetes Service manifest
```

---

## 🧱 The App

A minimal Node.js/Express API (`index.js`) that will eventually need two extra routes for Kubernetes to monitor it properly:

- `GET /healthz` — liveness check (is the process alive?)
- `GET /readyz` — readiness check (is the app ready to receive traffic?)

These are referenced in `k8s/deployment.yaml` under `livenessProbe` and `readinessProbe`, so they need to exist and return a `200` for the pod to be marked healthy.

---

## 🐳 Docker

### Dockerfile

- Base image: `node:18-alpine` (small footprint)
- Installs dependencies with `npm ci --omit=dev` for reproducible, production-only installs
- Copies app source after dependencies, to make use of Docker's layer caching
- Runs as the non-root `node` user (better security than running as root)
- Exposes port `3000`
- Sets `NODE_ENV=production`

Build and run manually:

```bash
docker build -t kubernetes-demo-api .
docker run -p 3000:3000 kubernetes-demo-api
```

### docker-compose.yaml (local dev only)

Used for local development with live reload:

```bash
docker compose up
```

- Mounts the local folder into the container (`.:/app`) so code changes reflect immediately
- Keeps `node_modules` inside the container via a separate volume, so the host's `node_modules` doesn't clash with the container's
- Runs `npm run dev` instead of the production `npm start`

> Note: `docker-compose.yaml` is for **local development**. It is not used when deploying to Kubernetes.

---

## ☸️ Kubernetes

### k8s/deployment.yaml

Defines **how the app should run** on the cluster:

| Setting | Value | Meaning |
|---|---|---|
| `replicas` | 2 | Run 2 identical pods for basic redundancy |
| `image` | `aryanhulawale/kubernetes-demo-api:latest` | Pulled from Docker Hub |
| `containerPort` | 3000 | Port the app listens on inside the pod |
| `resources.requests` | 100m CPU / 128Mi RAM | Minimum guaranteed resources |
| `resources.limits` | 500m CPU / 512Mi RAM | Hard cap per pod |
| `readinessProbe` | `GET /readyz` | Removes pod from Service traffic if it fails |
| `livenessProbe` | `GET /healthz` | Restarts the pod if it fails |

It also injects the pod's own name into the container as an env variable using the Downward API:

```yaml
env:
  - name: POD_NAME
    valueFrom:
      fieldRef:
        fieldPath: metadata.name
```

### k8s/services.yaml

Exposes the pods as a single stable network endpoint:

- `selector: app: kubernetes-demo-api` — routes traffic to any pod with this label
- `port: 3000` → `targetPort: 3000`
- `type: NodePort` — reachable on every node's IP on a high port, good for local/minikube testing
  - Switch to `type: LoadBalancer` when deploying to a real cloud provider (AWS/GCP/Azure) to get a public IP automatically

---

## 🚀 Deploying (deploy.sh)

`deploy.sh` automates the full workflow:

```bash
./deploy.sh
```

It will:
1. Build the Docker image, tagged as `<dockerhub-username>/kubernetes-demo-api:latest`
2. Push the image to Docker Hub
3. Apply both Kubernetes manifests:
   ```bash
   kubectl apply -f k8s/deployment.yaml
   kubectl apply -f k8s/services.yaml
   ```
4. Print the current pods and services so you can confirm the rollout

> Before running, make sure you're logged into Docker Hub (`docker login`) and your `kubectl` context points at the right cluster (`kubectl config current-context`).

---

## 🔍 Useful kubectl Commands (my learning cheat-sheet)

```bash
kubectl get pods                     # List running pods
kubectl get deployments              # Check deployment status
kubectl get services                 # Find the exposed port/IP
kubectl describe pod <pod-name>      # Debug a specific pod
kubectl logs <pod-name>              # View app logs
kubectl delete -f k8s/               # Tear everything down
kubectl rollout restart deployment kubernetes-demo-api   # Force a restart/redeploy
```

If using Minikube locally:

```bash
minikube service kubernetes-demo-api   # Opens the NodePort service in the browser
```

---

## 📝 Things I'm Learning / TODO

- [ ] Add `/healthz` and `/readyz` routes to `index.js` so the probes actually pass
- [ ] Add a `configMap`/`secret` for environment variables instead of hardcoding them
- [ ] Try `kubectl scale` to manually change replica count
- [ ] Try a rolling update by changing the image tag and re-applying
- [ ] Look into Horizontal Pod Autoscaling (HPA)
- [ ] Set up an Ingress instead of NodePort for cleaner routing

---

## 📦 Requirements

- Docker
- kubectl
- A Kubernetes cluster (Minikube, Kind, or a cloud provider)
- A Docker Hub account (or another container registry) for pushing images
