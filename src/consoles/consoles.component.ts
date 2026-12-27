import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  ButtonDangerDirective,
  ButtonGhostDangerDirective,
  ButtonGhostDirective,
  ButtonPrimaryDirective,
  CardDirective,
  PageSectionDirective,
} from '@crgolden/modules/primitives';
import { CuratorService } from '../curator/curator.service';
import {
  CONSOLE_PLATFORM_OPTIONS,
  ConsoleDeviceLinkState,
  ConsolePlatform,
  CONSOLE_PLATFORMS,
  ConsoleResponse,
  StorageDeviceResponse,
  StorageKind,
  STORAGE_KINDS,
} from '../curator/curator.models';
import { LoadingOverlayComponent } from '../shared/loading-overlay/loading-overlay.component';
import { ConsolesPageData } from './consoles.resolver';
import { APP_URLS, ROUTE_DATA_KEYS } from '../app/app-paths';
import {
  CONSOLES_LOAD_ERROR,
  CONSOLE_CREATE_ERROR,
  CONSOLE_DELETE_ERROR,
  CONSOLE_NAME_REQUIRED_ERROR,
  CONSOLE_PLATFORM_ERROR,
  CONSOLE_UPDATE_ERROR,
  DEVICES_LOAD_ERROR,
  DEVICE_ATTACH_ERROR,
  DEVICE_CAPACITY_REQUIRED_ERROR,
  DEVICE_CONSOLE_REQUIRED_ERROR,
  DEVICE_CREATE_ERROR,
  DEVICE_DELETE_ERROR,
  DEVICE_DETACH_ERROR,
  DEVICE_KIND_ERROR,
  DEVICE_NAME_REQUIRED_ERROR,
  DEVICE_UPDATE_ERROR,
  UNKNOWN_CONSOLE_NAME,
  defaultCapacityNoteFor,
} from './consoles.messages';
import { CatalogMetaDirective, CatalogTitleDirective, SpineLabelDirective } from '../shared/primitives/typography';
import { statusCodeOf } from '../shared/http-status';
import { trimmedOrNull } from '../shared/control-value';

export const DEVICE_LINK_LABELS: Record<ConsoleDeviceLinkState, string> = {
  linked: 'Linked to a PSN device',
  device_deactivated: 'Linked PSN device is deactivated',
  device_missing: 'Linked PSN device is no longer registered',
  not_checked: 'Linked to a PSN device (not checked; device harvesting is off)',
};

const TEMPLATE_URL = './consoles.component.html';

@Component({
  selector: 'app-consoles',
  imports: [
    FormsModule,
    LoadingOverlayComponent,
    RouterLink,
    PageSectionDirective,
    CardDirective,
    ButtonPrimaryDirective,
    ButtonGhostDirective,
    ButtonGhostDangerDirective,
    ButtonDangerDirective,
    CatalogMetaDirective,
    CatalogTitleDirective,
    SpineLabelDirective,
  ],
  templateUrl: TEMPLATE_URL,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsolesComponent {
  protected readonly appUrls = APP_URLS;
  protected readonly consolePlatformOptions = CONSOLE_PLATFORM_OPTIONS;
  protected readonly storageKinds = STORAGE_KINDS;

  private readonly curator = inject(CuratorService);
  private readonly route = inject(ActivatedRoute);

  protected readonly loading = signal(false);

  protected readonly consoles = signal<ConsoleResponse[]>([]);
  protected readonly consolesError = signal<string | null>(null);

  protected deviceLinkLabel(state: ConsoleDeviceLinkState): string {
    return DEVICE_LINK_LABELS[state];
  }

  protected readonly showConsoleForm = signal(false);
  protected readonly consoleName = signal<string | null>(null);
  protected readonly consolePlatform = signal<ConsolePlatform>(CONSOLE_PLATFORMS.ps5);
  protected readonly consoleModel = signal<string | null>(null);
  protected readonly consoleCapacityGb = signal<number | null>(null);
  protected readonly consoleUpdateBufferGb = signal(0);
  protected readonly consoleRoutingGenres = signal<string[]>([]);
  protected readonly genreOptions = signal<string[]>([]);
  protected readonly consoleFillOrder = signal(0);
  protected readonly creatingConsole = signal(false);
  protected readonly consoleFormError = signal<string | null>(null);
  protected readonly defaultCapacityNote = signal<string | null>(null);

  protected readonly editingConsoleId = signal<string | null>(null);
  protected readonly editConsoleName = signal<string | null>(null);
  protected readonly editConsoleCapacityGb = signal(0);
  protected readonly editConsoleUpdateBufferGb = signal(0);
  protected readonly editConsoleRoutingGenres = signal<string[]>([]);
  protected readonly editConsoleFillOrder = signal(0);
  protected readonly savingConsoleId = signal<string | null>(null);
  protected readonly consoleEditError = signal<string | null>(null);

  protected readonly confirmingDeleteConsoleId = signal<string | null>(null);
  protected readonly deletingConsoleId = signal<string | null>(null);

  protected readonly devices = signal<StorageDeviceResponse[]>([]);
  protected readonly devicesError = signal<string | null>(null);

  protected readonly showDeviceForm = signal(false);
  protected readonly deviceName = signal<string | null>(null);
  protected readonly deviceKind = signal<StorageKind>(STORAGE_KINDS.m2);
  protected readonly deviceCapacityGb = signal<number | null>(null);
  protected readonly deviceBufferGb = signal(0);
  protected readonly deviceConsoleId = signal<string | null>(null);
  protected readonly creatingDevice = signal(false);
  protected readonly deviceFormError = signal<string | null>(null);

  protected readonly editingDeviceId = signal<string | null>(null);
  protected readonly editDeviceName = signal<string | null>(null);
  protected readonly editDeviceCapacityGb = signal(0);
  protected readonly editDeviceBufferGb = signal(0);
  protected readonly savingDeviceId = signal<string | null>(null);
  protected readonly deviceEditError = signal<string | null>(null);

  protected readonly attachingDeviceId = signal<string | null>(null);
  protected readonly attachTargetConsoleId = signal<string | null>(null);
  protected readonly attachError = signal<string | null>(null);

  protected readonly confirmingDeleteDeviceId = signal<string | null>(null);
  protected readonly deletingDeviceId = signal<string | null>(null);

  constructor() {
    this.genreOptions.set((this.route.snapshot.data[ROUTE_DATA_KEYS.genres] as string[] | undefined) ?? []);
    const resolved = this.route.snapshot.data[ROUTE_DATA_KEYS.consoles] as ConsolesPageData | null;
    if (resolved === null) {
      this.consolesError.set(CONSOLES_LOAD_ERROR);
      return;
    }
    this.consoles.set(resolved.consoles);
    this.devices.set(resolved.devices);
  }

  private loadDevices(): void {
    this.loading.set(true);
    this.devicesError.set(null);
    this.curator.listStorageDevices().subscribe({
      next: (devices) => {
        this.devices.set(devices);
        this.loading.set(false);
      },
      error: () => {
        this.devicesError.set(DEVICES_LOAD_ERROR);
        this.loading.set(false);
      },
    });
  }

  protected consoleLabel(consoleId: string): string {
    return this.consoles().find((console) => console.console_id === consoleId)?.name ?? UNKNOWN_CONSOLE_NAME;
  }

  protected startCreatingConsole(): void {
    this.consoleName.set(null);
    this.consolePlatform.set(CONSOLE_PLATFORMS.ps5);
    this.consoleModel.set(null);
    this.consoleCapacityGb.set(null);
    this.consoleUpdateBufferGb.set(0);
    this.consoleRoutingGenres.set([]);
    this.consoleFillOrder.set(0);
    this.consoleFormError.set(null);
    this.defaultCapacityNote.set(null);
    this.showConsoleForm.set(true);
  }

  protected cancelCreatingConsole(): void {
    this.showConsoleForm.set(false);
  }

  protected createConsole(): void {
    const trimmedName = trimmedOrNull(this.consoleName());
    if (trimmedName === null) {
      this.consoleFormError.set(CONSOLE_NAME_REQUIRED_ERROR);
      return;
    }

    this.creatingConsole.set(true);
    this.consoleFormError.set(null);
    this.curator
      .createConsole({
        name: trimmedName,
        platform: this.consolePlatform(),
        raw_capacity_gb: this.consoleCapacityGb(),
        model: trimmedOrNull(this.consoleModel()),
        update_buffer_gb: this.consoleUpdateBufferGb(),
        routing_genres: this.consoleRoutingGenres(),
        fill_order: this.consoleFillOrder(),
      })
      .subscribe({
        next: (console) => {
          this.creatingConsole.set(false);
          this.showConsoleForm.set(false);
          this.consoles.update((consoles) => [...consoles, console]);
          if (console.capacity_is_default) {
            this.defaultCapacityNote.set(defaultCapacityNoteFor(console));
          }
        },
        error: (err: HttpErrorResponse) => {
          this.creatingConsole.set(false);
          this.consoleFormError.set(statusCodeOf(err) === HttpStatusCode.BadRequest ? CONSOLE_PLATFORM_ERROR : CONSOLE_CREATE_ERROR);
        },
      });
  }

  protected startEditingConsole(console: ConsoleResponse): void {
    this.editingConsoleId.set(console.console_id);
    this.editConsoleName.set(console.name);
    this.editConsoleCapacityGb.set(console.raw_capacity_gb);
    this.editConsoleUpdateBufferGb.set(console.update_buffer_gb);
    this.editConsoleRoutingGenres.set([...console.routing_genres]);
    this.editConsoleFillOrder.set(console.fill_order);
    this.consoleEditError.set(null);
  }

  protected cancelEditingConsole(): void {
    this.editingConsoleId.set(null);
  }

  protected saveConsole(consoleId: string): void {
    const trimmedName = trimmedOrNull(this.editConsoleName());
    if (trimmedName === null) {
      this.consoleEditError.set(CONSOLE_NAME_REQUIRED_ERROR);
      return;
    }

    this.savingConsoleId.set(consoleId);
    this.consoleEditError.set(null);
    this.curator
      .updateConsole(consoleId, {
        name: trimmedName,
        raw_capacity_gb: this.editConsoleCapacityGb(),
        update_buffer_gb: this.editConsoleUpdateBufferGb(),
        routing_genres: this.editConsoleRoutingGenres(),
        fill_order: this.editConsoleFillOrder(),
      })
      .subscribe({
        next: (updated) => {
          this.savingConsoleId.set(null);
          this.editingConsoleId.set(null);
          this.consoles.update((consoles) => consoles.map((console) => (console.console_id === consoleId ? updated : console)));
        },
        error: () => {
          this.savingConsoleId.set(null);
          this.consoleEditError.set(CONSOLE_UPDATE_ERROR);
        },
      });
  }

  protected confirmDeleteConsole(consoleId: string): void {
    this.confirmingDeleteConsoleId.set(consoleId);
  }

  protected cancelDeleteConsole(): void {
    this.confirmingDeleteConsoleId.set(null);
  }

  protected deleteConsole(consoleId: string): void {
    this.deletingConsoleId.set(consoleId);
    this.curator.deleteConsole(consoleId).subscribe({
      next: () => {
        this.deletingConsoleId.set(null);
        this.confirmingDeleteConsoleId.set(null);
        this.consoles.update((consoles) => consoles.filter((console) => console.console_id !== consoleId));
        this.loadDevices();
      },
      error: () => {
        this.deletingConsoleId.set(null);
        this.consolesError.set(CONSOLE_DELETE_ERROR);
      },
    });
  }

  protected startCreatingDevice(): void {
    this.deviceName.set(null);
    this.deviceKind.set(STORAGE_KINDS.m2);
    this.deviceCapacityGb.set(null);
    this.deviceBufferGb.set(0);
    this.deviceConsoleId.set(null);
    this.deviceFormError.set(null);
    this.showDeviceForm.set(true);
  }

  protected cancelCreatingDevice(): void {
    this.showDeviceForm.set(false);
  }

  protected createDevice(): void {
    const trimmedName = trimmedOrNull(this.deviceName());
    const capacityGb = this.deviceCapacityGb();
    if (trimmedName === null) {
      this.deviceFormError.set(DEVICE_NAME_REQUIRED_ERROR);
      return;
    }
    if (capacityGb === null || capacityGb <= 0) {
      this.deviceFormError.set(DEVICE_CAPACITY_REQUIRED_ERROR);
      return;
    }

    this.creatingDevice.set(true);
    this.deviceFormError.set(null);
    this.curator
      .createStorageDevice({
        name: trimmedName,
        kind: this.deviceKind(),
        capacity_gb: capacityGb,
        buffer_gb: this.deviceBufferGb(),
        console_id: this.deviceConsoleId(),
      })
      .subscribe({
        next: (device) => {
          this.creatingDevice.set(false);
          this.showDeviceForm.set(false);
          this.devices.update((devices) => [...devices, device]);
        },
        error: (err: HttpErrorResponse) => {
          this.creatingDevice.set(false);
          this.deviceFormError.set(statusCodeOf(err) === HttpStatusCode.BadRequest ? DEVICE_KIND_ERROR : DEVICE_CREATE_ERROR);
        },
      });
  }

  protected startEditingDevice(device: StorageDeviceResponse): void {
    this.editingDeviceId.set(device.device_id);
    this.editDeviceName.set(device.name);
    this.editDeviceCapacityGb.set(device.capacity_gb);
    this.editDeviceBufferGb.set(device.buffer_gb);
    this.deviceEditError.set(null);
  }

  protected cancelEditingDevice(): void {
    this.editingDeviceId.set(null);
  }

  protected saveDevice(deviceId: string): void {
    const trimmedName = trimmedOrNull(this.editDeviceName());
    if (trimmedName === null) {
      this.deviceEditError.set(DEVICE_NAME_REQUIRED_ERROR);
      return;
    }

    this.savingDeviceId.set(deviceId);
    this.deviceEditError.set(null);
    this.curator
      .updateStorageDevice(deviceId, {
        name: trimmedName,
        capacity_gb: this.editDeviceCapacityGb(),
        buffer_gb: this.editDeviceBufferGb(),
      })
      .subscribe({
        next: (updated) => {
          this.savingDeviceId.set(null);
          this.editingDeviceId.set(null);
          this.devices.update((devices) => devices.map((device) => (device.device_id === deviceId ? updated : device)));
        },
        error: () => {
          this.savingDeviceId.set(null);
          this.deviceEditError.set(DEVICE_UPDATE_ERROR);
        },
      });
  }

  protected startAttaching(deviceId: string): void {
    this.attachingDeviceId.set(deviceId);
    this.attachTargetConsoleId.set(null);
    this.attachError.set(null);
  }

  protected cancelAttaching(): void {
    this.attachingDeviceId.set(null);
  }

  protected attachDevice(deviceId: string): void {
    const consoleId = this.attachTargetConsoleId();
    if (consoleId === null) {
      this.attachError.set(DEVICE_CONSOLE_REQUIRED_ERROR);
      return;
    }
    this.curator.attachStorageDevice(deviceId, consoleId).subscribe({
      next: (updated) => {
        this.attachingDeviceId.set(null);
        this.devices.update((devices) => devices.map((device) => (device.device_id === deviceId ? updated : device)));
      },
      error: () => this.attachError.set(DEVICE_ATTACH_ERROR),
    });
  }

  protected detachDevice(deviceId: string): void {
    this.curator.detachStorageDevice(deviceId).subscribe({
      next: (updated) => {
        this.devices.update((devices) => devices.map((device) => (device.device_id === deviceId ? updated : device)));
      },
      error: () => this.devicesError.set(DEVICE_DETACH_ERROR),
    });
  }

  protected confirmDeleteDevice(deviceId: string): void {
    this.confirmingDeleteDeviceId.set(deviceId);
  }

  protected cancelDeleteDevice(): void {
    this.confirmingDeleteDeviceId.set(null);
  }

  protected deleteDevice(deviceId: string): void {
    this.deletingDeviceId.set(deviceId);
    this.curator.deleteStorageDevice(deviceId).subscribe({
      next: () => {
        this.deletingDeviceId.set(null);
        this.confirmingDeleteDeviceId.set(null);
        this.devices.update((devices) => devices.filter((device) => device.device_id !== deviceId));
      },
      error: () => {
        this.deletingDeviceId.set(null);
        this.devicesError.set(DEVICE_DELETE_ERROR);
      },
    });
  }
}
