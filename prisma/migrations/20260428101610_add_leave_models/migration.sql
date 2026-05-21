BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[LeaveRequest] (
    [id] NVARCHAR(1000) NOT NULL,
    [userId] NVARCHAR(1000) NOT NULL,
    [type] NVARCHAR(1000) NOT NULL CONSTRAINT [LeaveRequest_type_df] DEFAULT 'ANNUAL',
    [status] NVARCHAR(1000) NOT NULL CONSTRAINT [LeaveRequest_status_df] DEFAULT 'PENDING',
    [startDate] DATETIME2 NOT NULL,
    [endDate] DATETIME2 NOT NULL,
    [reason] NVARCHAR(1000),
    [approvedById] NVARCHAR(1000),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [LeaveRequest_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [LeaveRequest_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[LeaveBalance] (
    [id] NVARCHAR(1000) NOT NULL,
    [userId] NVARCHAR(1000) NOT NULL,
    [type] NVARCHAR(1000) NOT NULL CONSTRAINT [LeaveBalance_type_df] DEFAULT 'ANNUAL',
    [balance] FLOAT(53) NOT NULL CONSTRAINT [LeaveBalance_balance_df] DEFAULT 0,
    [year] INT NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [LeaveBalance_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [LeaveBalance_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [LeaveBalance_userId_type_year_key] UNIQUE NONCLUSTERED ([userId],[type],[year])
);

-- CreateTable
CREATE TABLE [dbo].[Holiday] (
    [id] NVARCHAR(1000) NOT NULL,
    [name] NVARCHAR(1000) NOT NULL,
    [date] DATE NOT NULL,
    [isRecurring] BIT NOT NULL CONSTRAINT [Holiday_isRecurring_df] DEFAULT 0,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Holiday_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [Holiday_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Holiday_date_key] UNIQUE NONCLUSTERED ([date])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [LeaveRequest_userId_idx] ON [dbo].[LeaveRequest]([userId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [LeaveRequest_status_idx] ON [dbo].[LeaveRequest]([status]);

-- AddForeignKey
ALTER TABLE [dbo].[LeaveRequest] ADD CONSTRAINT [LeaveRequest_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[user]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[LeaveRequest] ADD CONSTRAINT [LeaveRequest_approvedById_fkey] FOREIGN KEY ([approvedById]) REFERENCES [dbo].[user]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[LeaveBalance] ADD CONSTRAINT [LeaveBalance_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[user]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
