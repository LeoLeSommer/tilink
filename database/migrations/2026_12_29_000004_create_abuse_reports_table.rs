use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("abuse_reports", |table| {
            table.id();
            table.foreign_uuid("page_id").references("pages").cascade_on_delete();
            table.string("reason").length(32);
            table.text("details");
            table.string("reporter_email").length(254).nullable();
            table.string("status").length(16).default("open");
            table.timestamps();
            table.timestamp("handled_at").nullable();

            table.index(["page_id"]);
        })
        .await
}
