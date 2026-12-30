import {describe,expect,it} from 'vitest';
import {calculateVehicleFinancials} from '../src/domain/financialEngine';
describe('calculateVehicleFinancials',()=>{
 const vehicle={acquisition_amount:'50000.00'};
 it('does not count planned expenses as incurred cost',()=>{
  const result=calculateVehicleFinancials({vehicle,expenses:[{amount:'1000.00',amount_paid:'0.00',status:'planned'}]});
  expect(result.incurredCost).toBe('50000.00');expect(result.projectedCost).toBe('51000.00');
 });
 it('counts partial payments as cash paid while retaining full incurred cost and remaining obligation',()=>{
  const result=calculateVehicleFinancials({vehicle,expenses:[{amount:'1000.00',amount_paid:'400.00',status:'partially_paid'}]});
  expect(result.incurredCost).toBe('51000.00');expect(result.capitalDisbursed).toBe('50400.00');expect(result.outstandingObligations).toBe('600.00');
 });
 it('calculates contribution, margin and ROI for confirmed sales',()=>{
  const result=calculateVehicleFinancials({vehicle,expenses:[{amount:'1000.00',amount_paid:'1000.00',status:'paid'}],sale:{gross_amount:'60000.00',variable_costs:'500.00',status:'confirmed'}});
  expect(result.grossProfit).toBe('9000.00');expect(result.contributionResult).toBe('8500.00');expect(result.marginPercent).toBe('14.17');
 });
});
