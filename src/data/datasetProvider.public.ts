import type { ArchiveDataset } from '../types/world';
import publicDatasetJson from './publicDataset.generated.json';

const dataset = publicDatasetJson as unknown as ArchiveDataset;

export const RESOLVED_ARCHIVE_VERSION = dataset.version;
export const RESOLVED_DEFAULT_DATASET: ArchiveDataset = dataset;
