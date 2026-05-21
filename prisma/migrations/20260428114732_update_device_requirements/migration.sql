/*
  Warnings:

  - Made the column `ipAddress` on table `BiometricDevice` required. This step will fail if there are existing NULL values in that column.
  - Made the column `location` on table `BiometricDevice` required. This step will fail if there are existing NULL values in that column.

*/
BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[BiometricDevice] ALTER COLUMN [serialNumber] NVARCHAR(1000) NULL;
ALTER TABLE [dbo].[BiometricDevice] ALTER COLUMN [ipAddress] NVARCHAR(1000) NOT NULL;
ALTER TABLE [dbo].[BiometricDevice] ALTER COLUMN [location] NVARCHAR(1000) NOT NULL;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
