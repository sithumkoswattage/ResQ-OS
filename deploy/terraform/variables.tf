variable "location" {
  description = "Azure region. Student subscriptions are often limited to a few regions; change this if apply is rejected."
  type        = string
  default     = "indiasouthcentral"
}

variable "vm_size" {
  description = "B1s is in the 12-month free tier; B2s is roomier and uses student credit."
  type        = string
  default     = "Standard_B1s"
}

variable "admin_username" {
  type    = string
  default = "azureuser"
}

variable "name_prefix" {
  type    = string
  default = "resqos"
}

variable "ssh_source_address_prefix" {
  description = "Public IPv4 address (CIDR, e.g. 203.0.113.10/32) allowed to SSH into the VM. Set by Jenkins from SSH_SOURCE_ADDRESS_PREFIX."
  type        = string

  validation {
    condition     = can(cidrhost(var.ssh_source_address_prefix, 0)) && var.ssh_source_address_prefix != "0.0.0.0/0"
    error_message = "ssh_source_address_prefix must be a CIDR such as 203.0.113.10/32, and not 0.0.0.0/0."
  }
}
