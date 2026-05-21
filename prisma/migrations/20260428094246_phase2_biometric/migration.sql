BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[Department] (
    [id] NVARCHAR(1000) NOT NULL,
    [name] NVARCHAR(1000) NOT NULL,
    CONSTRAINT [Department_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Department_name_key] UNIQUE NONCLUSTERED ([name])
);

-- CreateTable
CREATE TABLE [dbo].[BiometricDevice] (
    [id] NVARCHAR(1000) NOT NULL,
    [name] NVARCHAR(1000) NOT NULL,
    [serialNumber] NVARCHAR(1000) NOT NULL,
    [ipAddress] NVARCHAR(1000),
    [port] INT NOT NULL CONSTRAINT [BiometricDevice_port_df] DEFAULT 4370,
    [location] NVARCHAR(1000),
    [deviceType] NVARCHAR(1000) NOT NULL CONSTRAINT [BiometricDevice_deviceType_df] DEFAULT 'FINGERPRINT',
    [connectionMode] NVARCHAR(1000) NOT NULL CONSTRAINT [BiometricDevice_connectionMode_df] DEFAULT 'PUSH',
    [status] NVARCHAR(1000) NOT NULL CONSTRAINT [BiometricDevice_status_df] DEFAULT 'OFFLINE',
    [lastSeenAt] DATETIME2,
    [lastSyncAt] DATETIME2,
    [authToken] NVARCHAR(1000),
    [usageType] NVARCHAR(1000) NOT NULL CONSTRAINT [BiometricDevice_usageType_df] DEFAULT 'BOTH',
    [gracePeriod] INT NOT NULL CONSTRAINT [BiometricDevice_gracePeriod_df] DEFAULT 10,
    [isActive] BIT NOT NULL CONSTRAINT [BiometricDevice_isActive_df] DEFAULT 1,
    [departmentId] NVARCHAR(1000),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [BiometricDevice_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [BiometricDevice_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [BiometricDevice_serialNumber_key] UNIQUE NONCLUSTERED ([serialNumber])
);

-- CreateTable
CREATE TABLE [dbo].[PunchLog] (
    [id] NVARCHAR(1000) NOT NULL,
    [deviceId] NVARCHAR(1000) NOT NULL,
    [employeeId] NVARCHAR(1000) NOT NULL,
    [punchTime] DATETIME2 NOT NULL,
    [punchType] NVARCHAR(1000) NOT NULL CONSTRAINT [PunchLog_punchType_df] DEFAULT 'UNKNOWN',
    [inputType] NVARCHAR(1000) NOT NULL CONSTRAINT [PunchLog_inputType_df] DEFAULT 'FINGERPRINT',
    [temperature] FLOAT(53),
    [isProcessed] BIT NOT NULL CONSTRAINT [PunchLog_isProcessed_df] DEFAULT 0,
    [rawPayload] NVARCHAR(max),
    [processingError] NVARCHAR(1000),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [PunchLog_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [PunchLog_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Attendance] (
    [id] NVARCHAR(1000) NOT NULL,
    [userId] NVARCHAR(1000) NOT NULL,
    [date] DATE NOT NULL,
    [clockIn] DATETIME2,
    [clockOut] DATETIME2,
    [status] NVARCHAR(1000) NOT NULL CONSTRAINT [Attendance_status_df] DEFAULT 'PRESENT',
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Attendance_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [Attendance_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Attendance_userId_date_key] UNIQUE NONCLUSTERED ([userId],[date])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [BiometricDevice_serialNumber_idx] ON [dbo].[BiometricDevice]([serialNumber]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [BiometricDevice_status_idx] ON [dbo].[BiometricDevice]([status]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [PunchLog_deviceId_punchTime_idx] ON [dbo].[PunchLog]([deviceId], [punchTime]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [PunchLog_employeeId_punchTime_idx] ON [dbo].[PunchLog]([employeeId], [punchTime]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [PunchLog_isProcessed_idx] ON [dbo].[PunchLog]([isProcessed]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Attendance_userId_date_idx] ON [dbo].[Attendance]([userId], [date]);

-- AddForeignKey
ALTER TABLE [dbo].[user] ADD CONSTRAINT [user_departmentId_fkey] FOREIGN KEY ([departmentId]) REFERENCES [dbo].[Department]([id]) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[BiometricDevice] ADD CONSTRAINT [BiometricDevice_departmentId_fkey] FOREIGN KEY ([departmentId]) REFERENCES [dbo].[Department]([id]) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[PunchLog] ADD CONSTRAINT [PunchLog_deviceId_fkey] FOREIGN KEY ([deviceId]) REFERENCES [dbo].[BiometricDevice]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[Attendance] ADD CONSTRAINT [Attendance_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[user]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
