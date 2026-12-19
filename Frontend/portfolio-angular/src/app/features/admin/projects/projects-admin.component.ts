import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { DataService } from '../../../core/services/data.service';

@Component({
  selector: 'app-projects-admin',
  standalone: false,
  templateUrl: './projects-admin.component.html',
  styleUrl: './projects-admin.component.scss'
})
export class ProjectsAdminComponent implements OnInit {
  private dataService = inject(DataService);
  private fb = inject(FormBuilder);
  private snackBar = inject(MatSnackBar);

  projects = signal<any[]>([]);
  isFormVisible = signal<boolean>(false);
  editId = signal<string | null>(null);

  displayedColumns: string[] = ['title', 'displayOrder', 'isFeatured', 'actions'];

  projectForm = this.fb.group({
    title: ['', Validators.required],
    description: ['', Validators.required],
    imageUrl: [''],
    projectUrl: [''],
    githubUrl: [''],
    technologies: [''],
    displayOrder: [0],
    isFeatured: [false]
  });

  ngOnInit() {
    this.loadProjects();
  }

  loadProjects() {
    this.dataService.getProjects().subscribe(res => this.projects.set(res));
  }

  onNewProject() {
    this.editId.set(null);
    this.projectForm.reset({
      title: '',
      description: '',
      imageUrl: '',
      projectUrl: '',
      githubUrl: '',
      technologies: '',
      displayOrder: 0,
      isFeatured: false
    });
    this.isFormVisible.set(true);
  }

  onEdit(project: any) {
    this.editId.set(project.id);
    this.projectForm.patchValue(project);
    this.isFormVisible.set(true);
  }

  onCancel() {
    this.isFormVisible.set(false);
  }

  onSubmit() {
    if (this.projectForm.invalid) return;

    const raw = this.projectForm.value;
    const payload = {
      title: raw.title ?? '',
      description: raw.description ?? '',
      imageUrl: raw.imageUrl ?? '',
      projectUrl: raw.projectUrl ?? '',
      githubUrl: raw.githubUrl ?? '',
      technologies: raw.technologies ?? '',
      displayOrder: raw.displayOrder ?? 0,
      isFeatured: raw.isFeatured ?? false
    };
    const id = this.editId();

    if (id) {
      const updatePayload = { id, ...payload };
      this.dataService.updateProject(id, updatePayload).subscribe({
        next: () => {
          this.snackBar.open('Project updated successfully.', 'Close', { duration: 3000 });
          this.isFormVisible.set(false);
          this.loadProjects();
        },
        error: (err) => this.snackBar.open(this.extractErrorMessage(err, 'Failed to update project.'), 'Close', { duration: 4000 })
      });
    } else {
      this.dataService.createProject(payload).subscribe({
        next: () => {
          this.snackBar.open('Project created successfully.', 'Close', { duration: 3000 });
          this.isFormVisible.set(false);
          this.loadProjects();
        },
        error: (err) => this.snackBar.open(this.extractErrorMessage(err, 'Failed to create project.'), 'Close', { duration: 4000 })
      });
    }
  }

  private extractErrorMessage(err: any, fallback: string): string {
    if (err?.error?.errors) {
      const messages = Object.values(err.error.errors).flat().filter(Boolean);
      if (messages.length > 0) return messages.join(' ');
    }
    return err?.error?.title || err?.error?.detail || fallback;
  }

  onDelete(id: string) {
    if (confirm('Are you sure you want to delete this project?')) {
      this.dataService.deleteProject(id).subscribe({
        next: () => {
          this.snackBar.open('Project deleted successfully.', 'Close', { duration: 3000 });
          this.loadProjects();
        },
        error: () => this.snackBar.open('Failed to delete project.', 'Close', { duration: 3000 })
      });
    }
  }
}
