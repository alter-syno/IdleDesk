CREATE TABLE "MockWorkspace" (
    "userId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MockWorkspace_pkey" PRIMARY KEY ("userId")
);

CREATE TABLE "MockWidgetToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "prefix" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MockWidgetToken_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MockWidgetToken_tokenHash_key" ON "MockWidgetToken"("tokenHash");
CREATE INDEX "MockWidgetToken_userId_idx" ON "MockWidgetToken"("userId");

ALTER TABLE "MockWorkspace" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MockWidgetToken" ENABLE ROW LEVEL SECURITY;
