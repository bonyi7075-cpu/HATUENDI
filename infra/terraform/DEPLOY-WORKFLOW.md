# AWS deployment workflow

The `.github/workflows/deploy.yml` workflow is manual-only and refuses to deploy
unless dispatched from `main`. It uses GitHub OIDC; do not store long-lived AWS
access keys in GitHub.

Configure repository settings:

- Actions variable `AWS_REGION` (for example `af-south-1`)
- Actions variable `VITE_API_BASE_URL` (for example `https://tickets.example.com/api/v1`)
- Actions secret `AWS_ROLE_TO_ASSUME` (an AWS IAM role trusted by this repository's
  GitHub OIDC identity)

The IAM role must permit ECR image push, ECS task-definition registration, ECS
service update/describe, service-stability wait, and `iam:PassRole` for the ECS
execution/task roles. Restrict the trust policy to this GitHub repository and the
`main` branch environment/subject.

The workflow builds immutable images, pushes them to the ECR repositories created
by Terraform, updates both task definitions to the new commit-tagged images, rolls
out ECS services and waits for stability. The Terraform baseline uses the names
`hatuendi-cluster`, `hatuendi-api`, `hatuendi-web`, `hatuendi-api` ECR and
`hatuendi-web` ECR. If you override the Terraform `name`, update the workflow
names consistently.

Run the initial database migration and Super Admin bootstrap as controlled one-off
ECS tasks before opening public registration/ticket sales. Deployment remains an
operator-approved action; this repository does not create AWS resources or run it
automatically on commits.
