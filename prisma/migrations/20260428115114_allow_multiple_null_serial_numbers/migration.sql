BEGIN TRY
    BEGIN TRAN;
    -- Drop the unique constraint that was created as a CONSTRAINT
    ALTER TABLE [dbo].[BiometricDevice] DROP CONSTRAINT [BiometricDevice_serialNumber_key];
    
    -- Create a filtered unique index that ignores NULLs. 
    -- This allows multiple machines to have NULL serial numbers.
    CREATE UNIQUE NONCLUSTERED INDEX [BiometricDevice_serialNumber_key]
    ON [dbo].[BiometricDevice]([serialNumber])
    WHERE [serialNumber] IS NOT NULL;
    
    COMMIT TRAN;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRAN;
    THROW;
END CATCH