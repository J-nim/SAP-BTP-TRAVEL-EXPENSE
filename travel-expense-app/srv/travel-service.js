//srv/travel-service.js
const cds = require('@sap/cds');
const { message } = require('@sap/cds/lib/log/cds-error');

module.exports = cds.service.impl(async function () {
    const { TravelRequests } = this.entities;

    // before hook :  생성전 유효성 검사
    this.before('CREATE', TravelRequests, async (req) => {
        const { departureDate, returnDate, amount } = req.data;

        // 출발일이 도착일보다 늦으면 오류 발생
        if (departureDate > returnDate) {
            req.error(400, 'Departure date cannot be later than return date.');
        }

        // 금액이 0이하 이면 오류 발생
        if (amount <= 0) {
            req.error(400, 'Amount must be greater than zero.');
        }
    });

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
});