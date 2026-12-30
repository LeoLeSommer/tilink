use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("suggestions", |table| {
            table.id();
            table
                .foreign_id("user_id")
                .nullable()
                .references("users")
                .null_on_delete();
            table.string("email").length(254).nullable();
            table.text("message");
            table.timestamps();

            table.index(["user_id"]);
        })
        .await
}
