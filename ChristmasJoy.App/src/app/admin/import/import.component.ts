import { Component } from '@angular/core';
import { UsersService } from '../../services/users.service';

@Component({
  standalone: false,
  selector: 'import-dashboard',
  templateUrl: './import.component.html',
  styleUrls: ['./import.component.css']
})
export class ImportComponent {
  password = '';
  errorMessage = '';
  alertMessage = '';
  fileToUpload: File = null;
  isUploading = false;
  isDragging = false;

  constructor(private usersService: UsersService) { }

  handleFileInput(files: FileList | null) {
    this.fileToUpload = files && files.length ? files.item(0) : null;
    this.alertMessage = '';
    this.errorMessage = '';
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;
    this.handleFileInput(event.dataTransfer?.files ?? null);
  }

  canUpload(): boolean {
    return !!this.fileToUpload && !!this.password && !this.isUploading;
  }

  uploadUsers() {
    if (!this.canUpload()) {
      return;
    }
    this.isUploading = true;
    this.errorMessage = '';
    this.alertMessage = '';
    this.usersService.uploadFile(this.fileToUpload, this.password).subscribe({
      next: result => {
        this.alertMessage = 'Uploaded users: ' + result.userCount;
        this.isUploading = false;
      },
      error: error => {
        this.errorMessage = typeof error === 'string' ? error : 'Upload failed.';
        this.isUploading = false;
      }
    });
  }
}
