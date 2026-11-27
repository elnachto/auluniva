import { Module } from '@nestjs/common';
import { CoursesModule } from '../courses/courses.module.js';
import { FilesController } from './files.controller.js';
import { FilesService } from './files.service.js';
import { FILE_STORAGE_DRIVER, LocalDiskStorageDriver } from './storage.driver.js';

@Module({
  imports: [CoursesModule],
  controllers: [FilesController],
  providers: [
    FilesService,
    LocalDiskStorageDriver,
    { provide: FILE_STORAGE_DRIVER, useExisting: LocalDiskStorageDriver },
  ],
  exports: [FilesService, FILE_STORAGE_DRIVER],
})
export class FilesModule {}
