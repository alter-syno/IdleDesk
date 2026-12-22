use garde::Validate;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Deserialize, Validate)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct PutRecipientRequest {
    #[garde(email, length(min = 3, max = 254))]
    pub email: String,
    #[garde(length(min = 1, max = 100))]
    pub display_name: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecipientDoc {
    #[serde(rename = "_id")]
    pub user_id: String,
    pub user_id_field: String,
    pub email_enc: String,
    pub display_name_enc: String,
}

#[derive(Debug, Clone)]
pub struct Recipient {
    pub user_id: String,
    pub email: String,
    pub display_name: String,
}
