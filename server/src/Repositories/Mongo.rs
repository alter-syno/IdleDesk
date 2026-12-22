use mongodb::bson::doc;
use mongodb::options::{IndexOptions, ReplaceOptions};
use mongodb::{Client, Database, IndexModel};
use std::time::Duration;

use crate::models::agent::AgentDoc;
use crate::models::delivery::DeliveryDoc;
use crate::models::error::AppError;
use crate::models::notification::NotificationDoc;
use crate::models::preferences::PreferencesDoc;
use crate::models::preset::Preset;
use crate::models::recipient::RecipientDoc;
use crate::models::widget::WidgetDoc;

pub async fn connect_and_init(
    uri: &str,
    db_name: &str,
    presets: &[Preset],
) -> Result<Database, AppError> {
    let client = Client::with_uri_str(uri)
        .await
        .map_err(|_| AppError::Internal)?;
    let db = client.database(db_name);
    create_indexes(&db).await?;
    seed_presets(&db, presets).await?;
    Ok(db)
}

async fn create_indexes(db: &Database) -> Result<(), AppError> {
    let ninety_days = Duration::from_secs(90 * 24 * 60 * 60);

    let agents = db.collection::<AgentDoc>("agents");
    agents
        .create_index(IndexModel::builder().keys(doc! { "userId": 1 }).build())
        .await
        .map_err(|_| AppError::Internal)?;
    agents
        .create_index(
            IndexModel::builder()
                .keys(doc! { "limits.nextResetAt": 1 })
                .build(),
        )
        .await
        .map_err(|_| AppError::Internal)?;

    let presets = db.collection::<Preset>("presets");
    presets
        .create_index(
            IndexModel::builder()
                .keys(doc! { "key": 1 })
                .options(IndexOptions::builder().unique(true).build())
                .build(),
        )
        .await
        .map_err(|_| AppError::Internal)?;

    let prefs = db.collection::<PreferencesDoc>("preferences");
    prefs
        .create_index(
            IndexModel::builder()
                .keys(doc! { "userIdField": 1 })
                .options(IndexOptions::builder().unique(true).build())
                .build(),
        )
        .await
        .map_err(|_| AppError::Internal)?;

    let recipients = db.collection::<RecipientDoc>("recipients");
    recipients
        .create_index(
            IndexModel::builder()
                .keys(doc! { "userIdField": 1 })
                .options(IndexOptions::builder().unique(true).build())
                .build(),
        )
        .await
        .map_err(|_| AppError::Internal)?;

    let notifications = db.collection::<NotificationDoc>("notifications");
    notifications
        .create_index(
            IndexModel::builder()
                .keys(doc! { "userId": 1, "createdAt": -1 })
                .build(),
        )
        .await
        .map_err(|_| AppError::Internal)?;
    notifications
        .create_index(
            IndexModel::builder()
                .keys(doc! { "createdAt": 1 })
                .options(IndexOptions::builder().expire_after(ninety_days).build())
                .build(),
        )
        .await
        .map_err(|_| AppError::Internal)?;

    let widgets = db.collection::<WidgetDoc>("widgetTokens");
    widgets
        .create_index(
            IndexModel::builder()
                .keys(doc! { "tokenHash": 1 })
                .options(IndexOptions::builder().unique(true).build())
                .build(),
        )
        .await
        .map_err(|_| AppError::Internal)?;
    widgets
        .create_index(IndexModel::builder().keys(doc! { "userId": 1 }).build())
        .await
        .map_err(|_| AppError::Internal)?;

    let deliveries = db.collection::<DeliveryDoc>("deliveries");
    deliveries
        .create_index(
            IndexModel::builder()
                .keys(doc! { "key": 1 })
                .options(IndexOptions::builder().unique(true).build())
                .build(),
        )
        .await
        .map_err(|_| AppError::Internal)?;
    deliveries
        .create_index(
            IndexModel::builder()
                .keys(doc! { "claimedAt": 1 })
                .options(IndexOptions::builder().expire_after(ninety_days).build())
                .build(),
        )
        .await
        .map_err(|_| AppError::Internal)?;

    Ok(())
}

async fn seed_presets(db: &Database, presets: &[Preset]) -> Result<(), AppError> {
    let col = db.collection::<Preset>("presets");
    for preset in presets {
        col.replace_one(doc! { "key": &preset.key }, preset)
            .with_options(ReplaceOptions::builder().upsert(true).build())
            .await
            .map_err(|_| AppError::Internal)?;
    }
    Ok(())
}
