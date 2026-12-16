import { ObjectId, type Filter } from 'mongodb';
import { findUsersByIds, reportsCollection, toObjectId } from '../db/collections.js';
import type { ReportDoc } from '../models/index.js';
import { AppError } from '../utils/appError.js';
import { paginate } from '../utils/pagination.js';
import type {
  CreateReportInput,
  ListReportsQuery,
  UpdateReportInput,
} from '../validators/report.validators.js';

export async function createReport(
  author: { userId: string; role: 'customer' | 'seller' },
  input: CreateReportInput,
) {
  const now = new Date();
  const newReport: ReportDoc = {
    _id: new ObjectId(),
    author: toObjectId(author.userId),
    authorRole: author.role,
    title: input.title,
    description: input.description,
    status: 'open',
    createdAt: now,
    updatedAt: now,
  };

  await reportsCollection().insertOne(newReport);
  return newReport;
}

export async function listMyReports(userId: string, page: number, limit: number) {
  return paginate(reportsCollection(), { author: toObjectId(userId) }, { page, limit });
}

export async function listReports(query: ListReportsQuery) {
  const filter: Filter<ReportDoc> = {};
  if (query.status) filter.status = query.status;
  if (query.authorRole) filter.authorRole = query.authorRole;

  const { items: reports, meta } = await paginate(reportsCollection(), filter, {
    page: query.page,
    limit: query.limit,
  });

  const authorsById = await findUsersByIds(
    reports.map((report) => report.author),
    { username: 1, email: 1, 'seller.companyName': 1 },
  );

  const items = reports.map((report) => ({
    ...report,
    author: authorsById.get(report.author.toString()) ?? null,
  }));

  return { items, meta };
}

export async function updateReport(reportId: string, adminId: string, input: UpdateReportInput) {
  const isResolved = input.status === 'resolved';
  const now = new Date();

  const updateOp = isResolved
    ? {
        $set: {
          status: input.status,
          adminNote: input.adminNote,
          resolvedAt: now,
          resolvedBy: toObjectId(adminId),
          updatedAt: now,
        },
      }
    : {
        $set: {
          status: input.status,
          adminNote: input.adminNote,
          updatedAt: now,
        },
        $unset: {
          resolvedAt: '' as const,
          resolvedBy: '' as const,
        },
      };

  const updatedReport = await reportsCollection().findOneAndUpdate(
    { _id: toObjectId(reportId) },
    updateOp,
    { returnDocument: 'after' },
  );

  if (!updatedReport) {
    throw AppError.notFound('Report not found');
  }

  return updatedReport;
}
