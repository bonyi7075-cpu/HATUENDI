# AWS deployment baseline

This Terraform baseline provisions a private PostgreSQL database, private Fargate
services, public HTTPS Application Load Balancer, ECR repositories, encrypted S3
media bucket, CloudWatch log groups and Secrets Manager configuration. The default
region is Cape Town (`af-south-1`); validate service availability, pricing and
latency before choosing the production region.

## Before applying

- Configure an encrypted, versioned remote Terraform state backend with locking.
  Do not use local state for production.
- Request/validate an ACM certificate in the same AWS region for the public hostname.
- Verify the sender domain/email in Amazon SES in the selected region and provide its identity ARN and sender address. The API sends ticket confirmation emails using the ECS task role; durable email retry/outbox handling still needs to be completed before launch.
- Create a DNS record pointing the hostname to the ALB after apply.
- Supply sensitive values through a secret manager or `TF_VAR_*` environment
  variables. Do not commit a real `terraform.tfvars`.
- Set strong DB and QR signing secrets. Configure real Daraja/Flutterwave merchant
  values only after their sandbox acceptance tests.
- The app configuration is stored in Secrets Manager; Terraform state therefore
  contains sensitive values. Protect the remote state with encryption, strict IAM
  and access logging.

## Deploy

1. Initialize and review the plan:

```sh
terraform init
terraform plan -out=tfplan
terraform show tfplan
terraform apply tfplan
```

2. Build and push immutable container tags to the ECR repository URLs from outputs.
   The repository Dockerfiles are at the project root and `backend/Dockerfile`.
3. Update `web_image_tag` and `api_image_tag`, then apply again to roll out ECS.
4. Confirm the public hostname and certificate are correct, then configure provider
   callbacks to the HTTPS API endpoint.
5. Run the initial migration as a controlled one-off ECS task using the API image and
   the same app secret, with command `npm run prisma:migrate:deploy`. Do not rely on
   the API service to race migrations at startup in production.
6. Provision the first Super Admin using the one-time bootstrap command in a trusted
   one-off task. Remove bootstrap variables after use.

## Cost and operations

The NAT gateway, ALB, Fargate tasks, RDS, logs and data transfer incur AWS charges.
The default database is single-AZ; set `db_multi_az = true` for production
availability. Configure CloudWatch alarms, AWS Backup, restore drills, WAF,
rate/abuse monitoring, RDS maintenance windows and a tested rollback procedure
before live ticket sales.

This is an infrastructure baseline, not a completed deployment. It does not create
DNS records, ACM certificates, merchant accounts or verified provider callbacks.
No cloud resources are provisioned by committing this code.
