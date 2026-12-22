interface Props {
  error: {
    status: number;
    message: string;
  };
}

export default function Error({ error }: Props) {
  return (
    <>
      <div className="flex min-h-screen items-center justify-center px-6 text-foreground">
        <main
          className="flex items-center gap-4 text-muted-foreground"
          id="main-content"
        >
          <h1 className="border-r border-border pr-4 text-lg font-medium text-foreground">
            {error.status}
          </h1>
          <p className="text-sm">{error.message}</p>
        </main>
      </div>
    </>
  );
}
