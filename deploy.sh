set -e

NAME="kubernetes-demo-api"
USERNAME="aryanhulawale"
IMAGE="$USERNAME/$NAME:latest"

echo "Creating Docker image..."
docker build -t $IMAGE .

echo "Pushing docker image to hub..."
docker push $IMAGE 

echo "Apply kubernetes manifests..."
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/services.yaml

echo "Getting Pods..."
kubectl get pods

echo "Getting Services..."
kubectl get services

echo "Getting Main Service..."
kubectl get service $IMAGE

