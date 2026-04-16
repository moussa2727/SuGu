var __esDecorate = (this && this.__esDecorate) || function (ctor, descriptorIn, decorators, contextIn, initializers, extraInitializers) {
    function accept(f) { if (f !== void 0 && typeof f !== "function") throw new TypeError("Function expected"); return f; }
    var kind = contextIn.kind, key = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
    var target = !descriptorIn && ctor ? contextIn["static"] ? ctor : ctor.prototype : null;
    var descriptor = descriptorIn || (target ? Object.getOwnPropertyDescriptor(target, contextIn.name) : {});
    var _, done = false;
    for (var i = decorators.length - 1; i >= 0; i--) {
        var context = {};
        for (var p in contextIn) context[p] = p === "access" ? {} : contextIn[p];
        for (var p in contextIn.access) context.access[p] = contextIn.access[p];
        context.addInitializer = function (f) { if (done) throw new TypeError("Cannot add initializers after decoration has completed"); extraInitializers.push(accept(f || null)); };
        var result = (0, decorators[i])(kind === "accessor" ? { get: descriptor.get, set: descriptor.set } : descriptor[key], context);
        if (kind === "accessor") {
            if (result === void 0) continue;
            if (result === null || typeof result !== "object") throw new TypeError("Object expected");
            if (_ = accept(result.get)) descriptor.get = _;
            if (_ = accept(result.set)) descriptor.set = _;
            if (_ = accept(result.init)) initializers.unshift(_);
        }
        else if (_ = accept(result)) {
            if (kind === "field") initializers.unshift(_);
            else descriptor[key] = _;
        }
    }
    if (target) Object.defineProperty(target, contextIn.name, descriptor);
    done = true;
};
var __runInitializers = (this && this.__runInitializers) || function (thisArg, initializers, value) {
    var useValue = arguments.length > 2;
    for (var i = 0; i < initializers.length; i++) {
        value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
    }
    return useValue ? value : void 0;
};
import { PartialType, PickType } from '@nestjs/mapped-types';
import { CreateOrderDto } from './create-order.dto';
import { IsUUID, IsOptional, IsEnum, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus, PaymentStatus } from '@prisma/client';
let UpdateOrderDto = (() => {
    let _classSuper = PartialType(PickType(CreateOrderDto, [
        'clientName',
        'clientPhone',
        'clientEmail',
        'shippingCost',
        'discount',
        'orderStatus',
        'paymentStatus',
    ]));
    let _id_decorators;
    let _id_initializers = [];
    let _id_extraInitializers = [];
    return class UpdateOrderDto extends _classSuper {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _id_decorators = [ApiPropertyOptional({ example: 'uuid', description: 'ID de la commande' }), IsOptional(), IsUUID()];
            __esDecorate(null, null, _id_decorators, { kind: "field", name: "id", static: false, private: false, access: { has: obj => "id" in obj, get: obj => obj.id, set: (obj, value) => { obj.id = value; } }, metadata: _metadata }, _id_initializers, _id_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        id = __runInitializers(this, _id_initializers, void 0);
        constructor() {
            super(...arguments);
            __runInitializers(this, _id_extraInitializers);
        }
    };
})();
export { UpdateOrderDto };
let UpdateOrderStatusDto = (() => {
    let _orderStatus_decorators;
    let _orderStatus_initializers = [];
    let _orderStatus_extraInitializers = [];
    let _reason_decorators;
    let _reason_initializers = [];
    let _reason_extraInitializers = [];
    return class UpdateOrderStatusDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _orderStatus_decorators = [ApiPropertyOptional({
                    example: 'CONFIRMED',
                    description: 'Statut de commande',
                }), IsEnum(OrderStatus)];
            _reason_decorators = [ApiPropertyOptional({
                    example: 'Statut modifié par admin',
                    description: 'Raison du changement',
                }), IsOptional(), IsString()];
            __esDecorate(null, null, _orderStatus_decorators, { kind: "field", name: "orderStatus", static: false, private: false, access: { has: obj => "orderStatus" in obj, get: obj => obj.orderStatus, set: (obj, value) => { obj.orderStatus = value; } }, metadata: _metadata }, _orderStatus_initializers, _orderStatus_extraInitializers);
            __esDecorate(null, null, _reason_decorators, { kind: "field", name: "reason", static: false, private: false, access: { has: obj => "reason" in obj, get: obj => obj.reason, set: (obj, value) => { obj.reason = value; } }, metadata: _metadata }, _reason_initializers, _reason_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        orderStatus = __runInitializers(this, _orderStatus_initializers, void 0);
        reason = (__runInitializers(this, _orderStatus_extraInitializers), __runInitializers(this, _reason_initializers, void 0));
        constructor() {
            __runInitializers(this, _reason_extraInitializers);
        }
    };
})();
export { UpdateOrderStatusDto };
let UpdatePaymentStatusDto = (() => {
    let _paymentStatus_decorators;
    let _paymentStatus_initializers = [];
    let _paymentStatus_extraInitializers = [];
    return class UpdatePaymentStatusDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _paymentStatus_decorators = [ApiPropertyOptional({ example: 'PAID', description: 'Statut de paiement' }), IsEnum(PaymentStatus)];
            __esDecorate(null, null, _paymentStatus_decorators, { kind: "field", name: "paymentStatus", static: false, private: false, access: { has: obj => "paymentStatus" in obj, get: obj => obj.paymentStatus, set: (obj, value) => { obj.paymentStatus = value; } }, metadata: _metadata }, _paymentStatus_initializers, _paymentStatus_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        paymentStatus = __runInitializers(this, _paymentStatus_initializers, void 0);
        constructor() {
            __runInitializers(this, _paymentStatus_extraInitializers);
        }
    };
})();
export { UpdatePaymentStatusDto };
