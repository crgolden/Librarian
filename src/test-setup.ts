import { getTestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { ɵresolveComponentResources as resolveComponentResources } from '@angular/core';
import { resolve } from 'node:path';
import { readComponentResources } from './test-setup-resources.io';

const SOURCE_FOLDER = 'src';

const resourceMap = readComponentResources(resolve(process.cwd(), SOURCE_FOLDER));

const resourceResolver = (url: string): Promise<{ text(): Promise<string> }> => {
  const filename = url.split('/').pop()?.split('\\').pop() ?? url;
  const content = resourceMap.get(filename);
  if (content === undefined) {
    throw new Error(`No component resource found for "${filename}" (requested as "${url}")`);
  }
  return Promise.resolve({ text: () => Promise.resolve(content) });
};

function addTheDialogMethodsJsdomDoesNotImplement(): void {
  const dialogPrototype: Partial<HTMLDialogElement> = HTMLDialogElement.prototype;
  if (dialogPrototype.showModal !== undefined) {
    return;
  }
  dialogPrototype.show = function (this: HTMLDialogElement): void {
    this.open = true;
  };
  dialogPrototype.showModal = function (this: HTMLDialogElement): void {
    this.open = true;
  };
  dialogPrototype.close = function (this: HTMLDialogElement, returnValue?: string): void {
    if (returnValue !== undefined) {
      this.returnValue = returnValue;
    }
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
}

addTheDialogMethodsJsdomDoesNotImplement();

getTestBed().initTestEnvironment(BrowserTestingModule, platformBrowserTesting());

beforeEach(async () => {
  await resolveComponentResources(resourceResolver);
});
