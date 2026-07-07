//srv/travel-service.js
//const cds = require('@sap/cds');
//const { SELECT } = require('@sap/cds/lib/ql/cds-ql');
//const { UPDATE, SELECT, INSERT } = require('@sap/cds/lib/ql/cds-ql');
//const { results } = require('@sap/cds/lib/utils/cds-utils');
//const { c } = require('@sap/cds/lib/utils/tar-lib');
//const { message } = require('@sap/cds/lib/log/cds-error');


const cds = require('@sap/cds');

module.exports = cds.service.impl(async function () {
    const { TravelRequests, ExpenseItems, ApprovalLogs } = this.entities;

    // ------------------------------------
    // Before Hooks :  검증로직
    // ------------------------------------


    // BH1. 출장 신청 생성 전 유효성 검사
    this.before('CREATE', TravelRequests, async (req) => {
        const { departureDate, returnDate, items } = req.data;

        // 출발일이 도착일보다 늦으면 오류 발생
        if (departureDate && returnDate && departureDate > returnDate) {
            return req.error(400, 'Departure date cannot be later than return date.');
        }

        // 금액이 0이하 이면 오류 발생
        ///if (amount <= 0) {
        ///    req.error(400, 'Amount must be greater than zero.');
        ///}
    });

    // BH2. 비용 항목 수정/생성 전 금액 검사.
    this.before(['CREATE','UPDATE'], ExpenseItems, async (req) => {
       const { amount } = req.data; 
       if (amount !== undefined && amount <= 0){
          return req.error(400, 'Amount must be greater than zero.');
       }
    });




    // ------------------------------------
    // After Hooks - 자동 계산
    // ------------------------------------
    
    
    // 비용항목 변경시 - 부모 신청의 totalAmount 재계산
    this.after(['CREATE','UPDATE','DELETE'], ExpenseItems, async (req) => {
       // 변경된 항목의 부모 TravelRequest ID 찾기
       const item = req.data || results;
       if (!item || !item.request_ID) return; // 부모가 없으면 종료
       await recalculateTotalAmount(item.request_ID);
    });

    // totalAmount 재계산 함수
    async function recalculateTotalAmount(requestId) {
        // 해당 신청의 모든 비용 항목 집계
        const result = await SELECT.one.from(ExpenseItems)
                       .columns('Sum(amount) as total')
                       .where({request_ID: requestId});

        const total = result?.total || 0;

        await UPDATE(TravelRequests).set({ totalAmount: total }).where({ ID: requestId });

        console.log(`Total amount for TravelRequest ID ${requestId} recalculated: ${total}`);
    }

    // ------------------------------------
    // Custom Action - 상태 전이
    // ------------------------------------

    // CA1. 제출 action.
    this.on('submit', TravelRequests, async ( req ) => {
        const { ID } = req.params[0]; // Assuming ID is passed as a parameter
        const request = await SELECT.one.from (TravelRequests).where({ ID });
        
        if (!request) return req.error(404, `Travel request with ID ${ID} not found.`);
        if (request.status !== 'Draft') {
            return req.error(409, `Cannot submit travel request in status ${request.status}.`);
        }   

        // 비용항목이 하나도 없으면 제출 불가
        const itemCount = await SELECT.one.from(ExpenseItems).columns(' count(*) as cnt ')
                               .where({ request_ID: ID });

        if ( !itemCount || itemCount.cnt === 0 ) {
            return req.error(400, 'Cannot submit travel request without any expense items.');
        }

        // 상태변경
        await UPDATE(TravelRequests).set({ status : 'Submitted' }).where({ ID });

        // 승인 이력 기록
        await INSERT.into(ApprovalLogs).entries({ 
            request_ID: ID,
            action : 'Submitted',
            comment : 'Travel request submitted.',
            actor : request.requester || 'System'
        });

        return await SELECT.one.from(TravelRequests).where({ ID });

    });

    // CA2. 승인 action
    this.on('approve', TravelRequests, async (req) => { 
        const { ID }      = req.params[0]; // Assuming ID is passed as a parameter
        const { comment } = req.data;
        const request = await SELECT.one.from (TravelRequests).where({ ID });

        if (!request) return req.error(404, `Travel request with ID ${ID} not found.`);
        if (request.status !== 'Submitted') {
            return req.error(409, `Cannot approve travel request in status ${request.status}.`);
        }

        // 상태변경
        await UPDATE(TravelRequests).set({ status: 'Approved' }).where({ ID });

       // 상태변경 이력 반영
        await INSERT.into(ApprovalLogs).entries({
            request_ID: ID,
            action: 'Approved',
            comment: comment || 'Travel request approved.',
            actor: req.user?.id || 'Manager'
        });

        req.info(`Travel request with ID ${ID} has been approved.`);
        return await SELECT.one.from(TravelRequests).where({ ID });
    });




    // CA3. 반려action

    this.on('reject', TravelRequests, async (req) => {
        const { ID } = request.params[0]; // Assuming ID is passed as a parameter
        const { comment } = req.data;
        const request = await SELECT.one.from(TravelRequests).where({ ID });

        if (!request) return req.error(404, `Travel request with ID ${ID} not found.`);
        if (request.status !== 'Submitted') {
            return req.error(409, `Cannot reject travel request in status ${request.status}.`);
        }

        // 상태변경
        await UPDATE(TravelRequests).set({ status: 'Rejected' }).where({ ID });

        // 상태변경 이력 반영
        await INSERT.into(ApprovalLogs).entries({
            request_ID: ID,
            action: 'Rejected',
            comment: comment || 'Travel request rejected.',
            actor: req.user?.id || 'Manager'
        });

        return await SELECT.one.from(TravelRequests).where({ ID });
});

//----------------------------------------
// Custom Function - 집계 조회
//----------------------------------------

this.on('getStatusSummary', async (req) => {
     const result = await SELECT.from(TravelRequests).columns('status','count(*) as count', 'sum(totalAmount) as totalAmount').groupBy('status');

     return result;
});


});







/*
    // after hook : 생성 후 처리
    this.after('CREATE', TravelRequests, async (req) => {
        //const { id } = req.data;
        //console.log(`Travel request with ID ${id} has been created.`);
        
        console.log('새 출장 신청 등록 : ${result.title} (신청자 : ${result.requester})');
    });

    // custom action : 상태변경(제출)
    this.on('submit', TravelRequests, async (req) => {
        const { ID } = req.data;

        const request = await SELECT.one.from(TravelRequests).where({ ID });

        if (!request) {
            return req.error(404, 'ID가 ${ID}인 출장 신청을 찾을 수 없습니다.');  
        }

        if (request.status !== 'Draft') {
            return req.error(409, '현재 상태: ${request.status}에서는 제출할 수 없습니다.);
         }   

         await UPDATE(TravelRequests)
            .set({ status: 'Submitted' })
            .where({ ID });
         return {message: '출장 신청이 제출되었습니다.', status: 'Submitted'};


        // 상태를 'Submitted'로 변경
        //await UPDATE(TravelRequests)
        //    .set({ status: 'Submitted' })
        //    .where({ ID });

        //console.log(`Travel request with ID ${ID} has been submitted.`);
    }); 
    */
