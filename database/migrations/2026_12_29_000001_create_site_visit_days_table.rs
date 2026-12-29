use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("site_visit_days", |table| {
            table.id();
            table.date("day");
            table.text("source").default("");
            table.text("medium").default("");
            table.text("campaign").default("");
            table.text("referrer_host").default("");
            table.integer("count").default(0);

            table.unique(["day", "source", "medium", "campaign", "referrer_host"]);
        })
        .await
}
