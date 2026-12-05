variable "aws_region" {
  type    = string
  default = "af-south-1"
}

variable "name" {
  type    = string
  default = "hatuendi"
}

variable "vpc_cidr" {
  type    = string
  default = "10.40.0.0/16"
}

variable "public_web_origin" {
  type = string
}

variable "certificate_arn" {
  type        = string
  description = "ACM certificate ARN covering the public web/API hostname."
}

variable "web_image_tag" {
  type    = string
  default = "latest"
}

variable "api_image_tag" {
  type    = string
  default = "latest"
}

variable "desired_count" {
  type    = number
  default = 1
}

variable "db_instance_class" {
  type    = string
  default = "db.t4g.micro"
}

variable "db_multi_az" {
  type    = bool
  default = false
}

variable "db_name" {
  type    = string
  default = "hatuendi"
}

variable "db_username" {
  type    = string
  default = "hatuendi_app"
}

variable "db_password" {
  type      = string
  sensitive = true
}

variable "qr_signing_secret" {
  type      = string
  sensitive = true
}

variable "daraja_consumer_key" {
  type      = string
  sensitive = true
  default   = ""
}

variable "daraja_consumer_secret" {
  type      = string
  sensitive = true
  default   = ""
}

variable "daraja_shortcode" {
  type      = string
  sensitive = true
  default   = ""
}

variable "daraja_passkey" {
  type      = string
  sensitive = true
  default   = ""
}

variable "daraja_callback_url" {
  type    = string
  default = ""
}

variable "daraja_transaction_type" {
  type    = string
  default = "CustomerPayBillOnline"
}

variable "flw_secret_key" {
  type      = string
  sensitive = true
  default   = ""
}

variable "flw_secret_hash" {
  type      = string
  sensitive = true
  default   = ""
}

variable "flw_redirect_url" {
  type    = string
  default = ""
}

variable "session_ttl_hours" {
  type    = number
  default = 12
}

variable "ses_from_email" {
  type        = string
  description = "Verified SES sender email address."
}

variable "ses_identity_arn" {
  type        = string
  description = "Verified SES identity ARN allowed to send transactional email."
}
