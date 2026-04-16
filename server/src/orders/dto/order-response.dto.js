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
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus, PaymentStatus } from '@prisma/client';
let OrderItemResponseDto = (() => {
    let _id_decorators;
    let _id_initializers = [];
    let _id_extraInitializers = [];
    let _productId_decorators;
    let _productId_initializers = [];
    let _productId_extraInitializers = [];
    let _productName_decorators;
    let _productName_initializers = [];
    let _productName_extraInitializers = [];
    let _unitPrice_decorators;
    let _unitPrice_initializers = [];
    let _unitPrice_extraInitializers = [];
    let _quantity_decorators;
    let _quantity_initializers = [];
    let _quantity_extraInitializers = [];
    let _subtotal_decorators;
    let _subtotal_initializers = [];
    let _subtotal_extraInitializers = [];
    let _managerProfileId_decorators;
    let _managerProfileId_initializers = [];
    let _managerProfileId_extraInitializers = [];
    let _companyName_decorators;
    let _companyName_initializers = [];
    let _companyName_extraInitializers = [];
    let _companySlug_decorators;
    let _companySlug_initializers = [];
    let _companySlug_extraInitializers = [];
    return class OrderItemResponseDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _id_decorators = [ApiProperty({ example: 'uuid' })];
            _productId_decorators = [ApiProperty({ example: 'product-uuid' })];
            _productName_decorators = [ApiProperty({ example: 'Nom du produit' })];
            _unitPrice_decorators = [ApiProperty({ example: 100.5 })];
            _quantity_decorators = [ApiProperty({ example: 2 })];
            _subtotal_decorators = [ApiProperty({ example: 201 })];
            _managerProfileId_decorators = [ApiPropertyOptional({ example: 'manager-uuid' })];
            _companyName_decorators = [ApiPropertyOptional({ example: "Nom de l'entreprise" })];
            _companySlug_decorators = [ApiPropertyOptional({ example: 'entreprise-slug' })];
            __esDecorate(null, null, _id_decorators, { kind: "field", name: "id", static: false, private: false, access: { has: obj => "id" in obj, get: obj => obj.id, set: (obj, value) => { obj.id = value; } }, metadata: _metadata }, _id_initializers, _id_extraInitializers);
            __esDecorate(null, null, _productId_decorators, { kind: "field", name: "productId", static: false, private: false, access: { has: obj => "productId" in obj, get: obj => obj.productId, set: (obj, value) => { obj.productId = value; } }, metadata: _metadata }, _productId_initializers, _productId_extraInitializers);
            __esDecorate(null, null, _productName_decorators, { kind: "field", name: "productName", static: false, private: false, access: { has: obj => "productName" in obj, get: obj => obj.productName, set: (obj, value) => { obj.productName = value; } }, metadata: _metadata }, _productName_initializers, _productName_extraInitializers);
            __esDecorate(null, null, _unitPrice_decorators, { kind: "field", name: "unitPrice", static: false, private: false, access: { has: obj => "unitPrice" in obj, get: obj => obj.unitPrice, set: (obj, value) => { obj.unitPrice = value; } }, metadata: _metadata }, _unitPrice_initializers, _unitPrice_extraInitializers);
            __esDecorate(null, null, _quantity_decorators, { kind: "field", name: "quantity", static: false, private: false, access: { has: obj => "quantity" in obj, get: obj => obj.quantity, set: (obj, value) => { obj.quantity = value; } }, metadata: _metadata }, _quantity_initializers, _quantity_extraInitializers);
            __esDecorate(null, null, _subtotal_decorators, { kind: "field", name: "subtotal", static: false, private: false, access: { has: obj => "subtotal" in obj, get: obj => obj.subtotal, set: (obj, value) => { obj.subtotal = value; } }, metadata: _metadata }, _subtotal_initializers, _subtotal_extraInitializers);
            __esDecorate(null, null, _managerProfileId_decorators, { kind: "field", name: "managerProfileId", static: false, private: false, access: { has: obj => "managerProfileId" in obj, get: obj => obj.managerProfileId, set: (obj, value) => { obj.managerProfileId = value; } }, metadata: _metadata }, _managerProfileId_initializers, _managerProfileId_extraInitializers);
            __esDecorate(null, null, _companyName_decorators, { kind: "field", name: "companyName", static: false, private: false, access: { has: obj => "companyName" in obj, get: obj => obj.companyName, set: (obj, value) => { obj.companyName = value; } }, metadata: _metadata }, _companyName_initializers, _companyName_extraInitializers);
            __esDecorate(null, null, _companySlug_decorators, { kind: "field", name: "companySlug", static: false, private: false, access: { has: obj => "companySlug" in obj, get: obj => obj.companySlug, set: (obj, value) => { obj.companySlug = value; } }, metadata: _metadata }, _companySlug_initializers, _companySlug_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        id = __runInitializers(this, _id_initializers, void 0);
        productId = (__runInitializers(this, _id_extraInitializers), __runInitializers(this, _productId_initializers, void 0));
        productName = (__runInitializers(this, _productId_extraInitializers), __runInitializers(this, _productName_initializers, void 0));
        unitPrice = (__runInitializers(this, _productName_extraInitializers), __runInitializers(this, _unitPrice_initializers, void 0));
        quantity = (__runInitializers(this, _unitPrice_extraInitializers), __runInitializers(this, _quantity_initializers, void 0));
        subtotal = (__runInitializers(this, _quantity_extraInitializers), __runInitializers(this, _subtotal_initializers, void 0));
        managerProfileId = (__runInitializers(this, _subtotal_extraInitializers), __runInitializers(this, _managerProfileId_initializers, void 0));
        companyName = (__runInitializers(this, _managerProfileId_extraInitializers), __runInitializers(this, _companyName_initializers, void 0));
        companySlug = (__runInitializers(this, _companyName_extraInitializers), __runInitializers(this, _companySlug_initializers, void 0));
        constructor() {
            __runInitializers(this, _companySlug_extraInitializers);
        }
    };
})();
export { OrderItemResponseDto };
let OrderHistoryResponseDto = (() => {
    let _id_decorators;
    let _id_initializers = [];
    let _id_extraInitializers = [];
    let _status_decorators;
    let _status_initializers = [];
    let _status_extraInitializers = [];
    let _description_decorators;
    let _description_initializers = [];
    let _description_extraInitializers = [];
    let _changedBy_decorators;
    let _changedBy_initializers = [];
    let _changedBy_extraInitializers = [];
    let _createdAt_decorators;
    let _createdAt_initializers = [];
    let _createdAt_extraInitializers = [];
    return class OrderHistoryResponseDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _id_decorators = [ApiProperty({ example: 'uuid' })];
            _status_decorators = [ApiProperty({ example: 'PENDING' })];
            _description_decorators = [ApiPropertyOptional({ example: 'Commande créée' })];
            _changedBy_decorators = [ApiPropertyOptional({ example: 'uuid' })];
            _createdAt_decorators = [ApiProperty({ example: '2024-01-01T00:00:00Z' })];
            __esDecorate(null, null, _id_decorators, { kind: "field", name: "id", static: false, private: false, access: { has: obj => "id" in obj, get: obj => obj.id, set: (obj, value) => { obj.id = value; } }, metadata: _metadata }, _id_initializers, _id_extraInitializers);
            __esDecorate(null, null, _status_decorators, { kind: "field", name: "status", static: false, private: false, access: { has: obj => "status" in obj, get: obj => obj.status, set: (obj, value) => { obj.status = value; } }, metadata: _metadata }, _status_initializers, _status_extraInitializers);
            __esDecorate(null, null, _description_decorators, { kind: "field", name: "description", static: false, private: false, access: { has: obj => "description" in obj, get: obj => obj.description, set: (obj, value) => { obj.description = value; } }, metadata: _metadata }, _description_initializers, _description_extraInitializers);
            __esDecorate(null, null, _changedBy_decorators, { kind: "field", name: "changedBy", static: false, private: false, access: { has: obj => "changedBy" in obj, get: obj => obj.changedBy, set: (obj, value) => { obj.changedBy = value; } }, metadata: _metadata }, _changedBy_initializers, _changedBy_extraInitializers);
            __esDecorate(null, null, _createdAt_decorators, { kind: "field", name: "createdAt", static: false, private: false, access: { has: obj => "createdAt" in obj, get: obj => obj.createdAt, set: (obj, value) => { obj.createdAt = value; } }, metadata: _metadata }, _createdAt_initializers, _createdAt_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        id = __runInitializers(this, _id_initializers, void 0);
        status = (__runInitializers(this, _id_extraInitializers), __runInitializers(this, _status_initializers, void 0));
        description = (__runInitializers(this, _status_extraInitializers), __runInitializers(this, _description_initializers, void 0));
        changedBy = (__runInitializers(this, _description_extraInitializers), __runInitializers(this, _changedBy_initializers, void 0));
        createdAt = (__runInitializers(this, _changedBy_extraInitializers), __runInitializers(this, _createdAt_initializers, void 0));
        constructor() {
            __runInitializers(this, _createdAt_extraInitializers);
        }
    };
})();
export { OrderHistoryResponseDto };
let OrderResponseDto = (() => {
    let _id_decorators;
    let _id_initializers = [];
    let _id_extraInitializers = [];
    let _orderNumber_decorators;
    let _orderNumber_initializers = [];
    let _orderNumber_extraInitializers = [];
    let _clientId_decorators;
    let _clientId_initializers = [];
    let _clientId_extraInitializers = [];
    let _clientName_decorators;
    let _clientName_initializers = [];
    let _clientName_extraInitializers = [];
    let _clientPhone_decorators;
    let _clientPhone_initializers = [];
    let _clientPhone_extraInitializers = [];
    let _clientEmail_decorators;
    let _clientEmail_initializers = [];
    let _clientEmail_extraInitializers = [];
    let _subtotal_decorators;
    let _subtotal_initializers = [];
    let _subtotal_extraInitializers = [];
    let _shippingCost_decorators;
    let _shippingCost_initializers = [];
    let _shippingCost_extraInitializers = [];
    let _taxAmount_decorators;
    let _taxAmount_initializers = [];
    let _taxAmount_extraInitializers = [];
    let _discount_decorators;
    let _discount_initializers = [];
    let _discount_extraInitializers = [];
    let _totalAmount_decorators;
    let _totalAmount_initializers = [];
    let _totalAmount_extraInitializers = [];
    let _orderStatus_decorators;
    let _orderStatus_initializers = [];
    let _orderStatus_extraInitializers = [];
    let _paymentStatus_decorators;
    let _paymentStatus_initializers = [];
    let _paymentStatus_extraInitializers = [];
    let _deliveryStatus_decorators;
    let _deliveryStatus_initializers = [];
    let _deliveryStatus_extraInitializers = [];
    let _items_decorators;
    let _items_initializers = [];
    let _items_extraInitializers = [];
    let _history_decorators;
    let _history_initializers = [];
    let _history_extraInitializers = [];
    let _createdAt_decorators;
    let _createdAt_initializers = [];
    let _createdAt_extraInitializers = [];
    let _updatedAt_decorators;
    let _updatedAt_initializers = [];
    let _updatedAt_extraInitializers = [];
    return class OrderResponseDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _id_decorators = [ApiProperty({ example: 'uuid' })];
            _orderNumber_decorators = [ApiProperty({ example: 'ORD-2024-001' })];
            _clientId_decorators = [ApiProperty({ example: 'uuid' })];
            _clientName_decorators = [ApiProperty({ example: 'John Doe' })];
            _clientPhone_decorators = [ApiProperty({ example: '+212600000000' })];
            _clientEmail_decorators = [ApiProperty({ example: 'client@example.com' })];
            _subtotal_decorators = [ApiProperty({ example: 201 })];
            _shippingCost_decorators = [ApiProperty({ example: 20 })];
            _taxAmount_decorators = [ApiProperty({ example: 0 })];
            _discount_decorators = [ApiProperty({ example: 0 })];
            _totalAmount_decorators = [ApiProperty({ example: 221 })];
            _orderStatus_decorators = [ApiProperty({ example: 'PENDING', enum: OrderStatus })];
            _paymentStatus_decorators = [ApiProperty({ example: 'PENDING', enum: PaymentStatus })];
            _deliveryStatus_decorators = [ApiPropertyOptional({ example: 'En préparation' })];
            _items_decorators = [ApiProperty({ type: [OrderItemResponseDto] })];
            _history_decorators = [ApiProperty({ type: [OrderHistoryResponseDto] })];
            _createdAt_decorators = [ApiProperty({ example: '2024-01-01T00:00:00Z' })];
            _updatedAt_decorators = [ApiProperty({ example: '2024-01-01T00:00:00Z' })];
            __esDecorate(null, null, _id_decorators, { kind: "field", name: "id", static: false, private: false, access: { has: obj => "id" in obj, get: obj => obj.id, set: (obj, value) => { obj.id = value; } }, metadata: _metadata }, _id_initializers, _id_extraInitializers);
            __esDecorate(null, null, _orderNumber_decorators, { kind: "field", name: "orderNumber", static: false, private: false, access: { has: obj => "orderNumber" in obj, get: obj => obj.orderNumber, set: (obj, value) => { obj.orderNumber = value; } }, metadata: _metadata }, _orderNumber_initializers, _orderNumber_extraInitializers);
            __esDecorate(null, null, _clientId_decorators, { kind: "field", name: "clientId", static: false, private: false, access: { has: obj => "clientId" in obj, get: obj => obj.clientId, set: (obj, value) => { obj.clientId = value; } }, metadata: _metadata }, _clientId_initializers, _clientId_extraInitializers);
            __esDecorate(null, null, _clientName_decorators, { kind: "field", name: "clientName", static: false, private: false, access: { has: obj => "clientName" in obj, get: obj => obj.clientName, set: (obj, value) => { obj.clientName = value; } }, metadata: _metadata }, _clientName_initializers, _clientName_extraInitializers);
            __esDecorate(null, null, _clientPhone_decorators, { kind: "field", name: "clientPhone", static: false, private: false, access: { has: obj => "clientPhone" in obj, get: obj => obj.clientPhone, set: (obj, value) => { obj.clientPhone = value; } }, metadata: _metadata }, _clientPhone_initializers, _clientPhone_extraInitializers);
            __esDecorate(null, null, _clientEmail_decorators, { kind: "field", name: "clientEmail", static: false, private: false, access: { has: obj => "clientEmail" in obj, get: obj => obj.clientEmail, set: (obj, value) => { obj.clientEmail = value; } }, metadata: _metadata }, _clientEmail_initializers, _clientEmail_extraInitializers);
            __esDecorate(null, null, _subtotal_decorators, { kind: "field", name: "subtotal", static: false, private: false, access: { has: obj => "subtotal" in obj, get: obj => obj.subtotal, set: (obj, value) => { obj.subtotal = value; } }, metadata: _metadata }, _subtotal_initializers, _subtotal_extraInitializers);
            __esDecorate(null, null, _shippingCost_decorators, { kind: "field", name: "shippingCost", static: false, private: false, access: { has: obj => "shippingCost" in obj, get: obj => obj.shippingCost, set: (obj, value) => { obj.shippingCost = value; } }, metadata: _metadata }, _shippingCost_initializers, _shippingCost_extraInitializers);
            __esDecorate(null, null, _taxAmount_decorators, { kind: "field", name: "taxAmount", static: false, private: false, access: { has: obj => "taxAmount" in obj, get: obj => obj.taxAmount, set: (obj, value) => { obj.taxAmount = value; } }, metadata: _metadata }, _taxAmount_initializers, _taxAmount_extraInitializers);
            __esDecorate(null, null, _discount_decorators, { kind: "field", name: "discount", static: false, private: false, access: { has: obj => "discount" in obj, get: obj => obj.discount, set: (obj, value) => { obj.discount = value; } }, metadata: _metadata }, _discount_initializers, _discount_extraInitializers);
            __esDecorate(null, null, _totalAmount_decorators, { kind: "field", name: "totalAmount", static: false, private: false, access: { has: obj => "totalAmount" in obj, get: obj => obj.totalAmount, set: (obj, value) => { obj.totalAmount = value; } }, metadata: _metadata }, _totalAmount_initializers, _totalAmount_extraInitializers);
            __esDecorate(null, null, _orderStatus_decorators, { kind: "field", name: "orderStatus", static: false, private: false, access: { has: obj => "orderStatus" in obj, get: obj => obj.orderStatus, set: (obj, value) => { obj.orderStatus = value; } }, metadata: _metadata }, _orderStatus_initializers, _orderStatus_extraInitializers);
            __esDecorate(null, null, _paymentStatus_decorators, { kind: "field", name: "paymentStatus", static: false, private: false, access: { has: obj => "paymentStatus" in obj, get: obj => obj.paymentStatus, set: (obj, value) => { obj.paymentStatus = value; } }, metadata: _metadata }, _paymentStatus_initializers, _paymentStatus_extraInitializers);
            __esDecorate(null, null, _deliveryStatus_decorators, { kind: "field", name: "deliveryStatus", static: false, private: false, access: { has: obj => "deliveryStatus" in obj, get: obj => obj.deliveryStatus, set: (obj, value) => { obj.deliveryStatus = value; } }, metadata: _metadata }, _deliveryStatus_initializers, _deliveryStatus_extraInitializers);
            __esDecorate(null, null, _items_decorators, { kind: "field", name: "items", static: false, private: false, access: { has: obj => "items" in obj, get: obj => obj.items, set: (obj, value) => { obj.items = value; } }, metadata: _metadata }, _items_initializers, _items_extraInitializers);
            __esDecorate(null, null, _history_decorators, { kind: "field", name: "history", static: false, private: false, access: { has: obj => "history" in obj, get: obj => obj.history, set: (obj, value) => { obj.history = value; } }, metadata: _metadata }, _history_initializers, _history_extraInitializers);
            __esDecorate(null, null, _createdAt_decorators, { kind: "field", name: "createdAt", static: false, private: false, access: { has: obj => "createdAt" in obj, get: obj => obj.createdAt, set: (obj, value) => { obj.createdAt = value; } }, metadata: _metadata }, _createdAt_initializers, _createdAt_extraInitializers);
            __esDecorate(null, null, _updatedAt_decorators, { kind: "field", name: "updatedAt", static: false, private: false, access: { has: obj => "updatedAt" in obj, get: obj => obj.updatedAt, set: (obj, value) => { obj.updatedAt = value; } }, metadata: _metadata }, _updatedAt_initializers, _updatedAt_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        id = __runInitializers(this, _id_initializers, void 0);
        orderNumber = (__runInitializers(this, _id_extraInitializers), __runInitializers(this, _orderNumber_initializers, void 0));
        clientId = (__runInitializers(this, _orderNumber_extraInitializers), __runInitializers(this, _clientId_initializers, void 0));
        clientName = (__runInitializers(this, _clientId_extraInitializers), __runInitializers(this, _clientName_initializers, void 0));
        clientPhone = (__runInitializers(this, _clientName_extraInitializers), __runInitializers(this, _clientPhone_initializers, void 0));
        clientEmail = (__runInitializers(this, _clientPhone_extraInitializers), __runInitializers(this, _clientEmail_initializers, void 0));
        subtotal = (__runInitializers(this, _clientEmail_extraInitializers), __runInitializers(this, _subtotal_initializers, void 0));
        shippingCost = (__runInitializers(this, _subtotal_extraInitializers), __runInitializers(this, _shippingCost_initializers, void 0));
        taxAmount = (__runInitializers(this, _shippingCost_extraInitializers), __runInitializers(this, _taxAmount_initializers, void 0));
        discount = (__runInitializers(this, _taxAmount_extraInitializers), __runInitializers(this, _discount_initializers, void 0));
        totalAmount = (__runInitializers(this, _discount_extraInitializers), __runInitializers(this, _totalAmount_initializers, void 0));
        orderStatus = (__runInitializers(this, _totalAmount_extraInitializers), __runInitializers(this, _orderStatus_initializers, void 0));
        paymentStatus = (__runInitializers(this, _orderStatus_extraInitializers), __runInitializers(this, _paymentStatus_initializers, void 0));
        deliveryStatus = (__runInitializers(this, _paymentStatus_extraInitializers), __runInitializers(this, _deliveryStatus_initializers, void 0));
        items = (__runInitializers(this, _deliveryStatus_extraInitializers), __runInitializers(this, _items_initializers, void 0));
        history = (__runInitializers(this, _items_extraInitializers), __runInitializers(this, _history_initializers, void 0));
        createdAt = (__runInitializers(this, _history_extraInitializers), __runInitializers(this, _createdAt_initializers, void 0));
        updatedAt = (__runInitializers(this, _createdAt_extraInitializers), __runInitializers(this, _updatedAt_initializers, void 0));
        constructor() {
            __runInitializers(this, _updatedAt_extraInitializers);
        }
    };
})();
export { OrderResponseDto };
let OrderListResponseDto = (() => {
    let _data_decorators;
    let _data_initializers = [];
    let _data_extraInitializers = [];
    let _meta_decorators;
    let _meta_initializers = [];
    let _meta_extraInitializers = [];
    return class OrderListResponseDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _data_decorators = [ApiProperty({ type: [OrderResponseDto] })];
            _meta_decorators = [ApiProperty({
                    example: { total: 10, page: 1, limit: 10, totalPages: 1 },
                })];
            __esDecorate(null, null, _data_decorators, { kind: "field", name: "data", static: false, private: false, access: { has: obj => "data" in obj, get: obj => obj.data, set: (obj, value) => { obj.data = value; } }, metadata: _metadata }, _data_initializers, _data_extraInitializers);
            __esDecorate(null, null, _meta_decorators, { kind: "field", name: "meta", static: false, private: false, access: { has: obj => "meta" in obj, get: obj => obj.meta, set: (obj, value) => { obj.meta = value; } }, metadata: _metadata }, _meta_initializers, _meta_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        data = __runInitializers(this, _data_initializers, void 0);
        meta = (__runInitializers(this, _data_extraInitializers), __runInitializers(this, _meta_initializers, void 0));
        constructor() {
            __runInitializers(this, _meta_extraInitializers);
        }
    };
})();
export { OrderListResponseDto };
