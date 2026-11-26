import {idParam, route} from '../../../../lib/api';
import * as transactions from '../../../../lib/services/transaction';
import {text} from '../../../../lib/form';

// PATCH /api/transactions/:id {reason}: pembatalan langsung oleh Admin (KF-KOR-04). Tidak ada DELETE (ADR-005).
export const PATCH = route({role: 'ADMIN'}, ({me, body, params}) => transactions.cancelDirect(me, idParam(params), text(body, 'reason', 'Alasan', {max: 500})));
