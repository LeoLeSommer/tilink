use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table.string("acquisition_source").length(64).nullable();
            table.string("acquisition_medium").length(64).nullable();
            table.string("acquisition_campaign").length(96).nullable();
            table.string("acquisition_referrer_host").length(255).nullable();
        })
        .await
}
