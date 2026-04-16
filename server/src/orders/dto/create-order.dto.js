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
import { IsString, IsUUID, IsNumber, IsOptional, IsEnum, IsArray, ValidateNested, Min, } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus, PaymentStatus } from '@prisma/client';
let CreateOrderItemDto = (() => {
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
    return class CreateOrderItemDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _productId_decorators = [ApiProperty({ example: 'product-uuid', description: 'ID du produit' }), IsUUID()];
            _productName_decorators = [ApiProperty({
                    example: 'Nom du produit',
                    description: 'Nom du produit (snapshot)',
                }), IsString()];
            _unitPrice_decorators = [ApiProperty({
                    example: 100.5,
                    description: 'Prix unitaire',
                }), IsNumber(), Min(0)];
            _quantity_decorators = [ApiProperty({
                    example: 2,
                    description: 'Quantité',
                }), IsNumber(), Min(1)];
            __esDecorate(null, null, _productId_decorators, { kind: "field", name: "productId", static: false, private: false, access: { has: obj => "productId" in obj, get: obj => obj.productId, set: (obj, value) => { obj.productId = value; } }, metadata: _metadata }, _productId_initializers, _productId_extraInitializers);
            __esDecorate(null, null, _productName_decorators, { kind: "field", name: "productName", static: false, private: false, access: { has: obj => "productName" in obj, get: obj => obj.productName, set: (obj, value) => { obj.productName = value; } }, metadata: _metadata }, _productName_initializers, _productName_extraInitializers);
            __esDecorate(null, null, _unitPrice_decorators, { kind: "field", name: "unitPrice", static: false, private: false, access: { has: obj => "unitPrice" in obj, get: obj => obj.unitPrice, set: (obj, value) => { obj.unitPrice = value; } }, metadata: _metadata }, _unitPrice_initializers, _unitPrice_extraInitializers);
            __esDecorate(null, null, _quantity_decorators, { kind: "field", name: "quantity", static: false, private: false, access: { has: obj => "quantity" in obj, get: obj => obj.quantity, set: (obj, value) => { obj.quantity = value; } }, metadata: _metadata }, _quantity_initializers, _quantity_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        productId = __runInitializers(this, _productId_initializers, void 0);
        productName = (__runInitializers(this, _productId_extraInitializers), __runInitializers(this, _productName_initializers, void 0));
        unitPrice = (__runInitializers(this, _productName_extraInitializers), __runInitializers(this, _unitPrice_initializers, void 0));
        quantity = (__runInitializers(this, _unitPrice_extraInitializers), __runInitializers(this, _quantity_initializers, void 0));
        constructor() {
            __runInitializers(this, _quantity_extraInitializers);
        }
    };
})();
let CreateOrderDto = (() => {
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
    let _shippingCost_decorators;
    let _shippingCost_initializers = [];
    let _shippingCost_extraInitializers = [];
    let _discount_decorators;
    let _discount_initializers = [];
    let _discount_extraInitializers = [];
    let _orderStatus_decorators;
    let _orderStatus_initializers = [];
    let _orderStatus_extraInitializers = [];
    let _paymentStatus_decorators;
    let _paymentStatus_initializers = [];
    let _paymentStatus_extraInitializers = [];
    let _items_decorators;
    let _items_initializers = [];
    let _items_extraInitializers = [];
    return class CreateOrderDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _clientId_decorators = [ApiProperty({ example: 'uuid', description: 'ID du client' }), IsUUID()];
            _clientName_decorators = [ApiProperty({ example: 'John Doe', description: 'Nom du client' }), IsString()];
            _clientPhone_decorators = [ApiProperty({ example: '+212600000000', description: 'Téléphone du client' }), IsString()];
            _clientEmail_decorators = [ApiProperty({
                    example: 'client@example.com',
                    description: 'Email du client',
                }), IsString()];
            _shippingCost_decorators = [ApiPropertyOptional({ example: 0, description: 'Frais de livraison' }), IsOptional(), IsNumber(), Min(0)];
            _discount_decorators = [ApiPropertyOptional({ example: 0, description: 'Remise' }), IsOptional(), IsNumber(), Min(0)];
            _orderStatus_decorators = [ApiPropertyOptional({
                    example: 'PENDING',
                    description: 'Statut de commande',
                }), IsOptional(), IsEnum(OrderStatus)];
            _paymentStatus_decorators = [ApiPropertyOptional({
                    example: 'PENDING',
                    description: 'Statut de paiement',
                }), IsOptional(), IsEnum(PaymentStatus)];
            _items_decorators = [ApiProperty({
                    type: [CreateOrderItemDto],
                    description: 'Articles de la commande',
                }), IsArray(), ValidateNested({ each: true }), Type(() => CreateOrderItemDto)];
            __esDecorate(null, null, _clientId_decorators, { kind: "field", name: "clientId", static: false, private: false, access: { has: obj => "clientId" in obj, get: obj => obj.clientId, set: (obj, value) => { obj.clientId = value; } }, metadata: _metadata }, _clientId_initializers, _clientId_extraInitializers);
            __esDecorate(null, null, _clientName_decorators, { kind: "field", name: "clientName", static: false, private: false, access: { has: obj => "clientName" in obj, get: obj => obj.clientName, set: (obj, value) => { obj.clientName = value; } }, metadata: _metadata }, _clientName_initializers, _clientName_extraInitializers);
            __esDecorate(null, null, _clientPhone_decorators, { kind: "field", name: "clientPhone", static: false, private: false, access: { has: obj => "clientPhone" in obj, get: obj => obj.clientPhone, set: (obj, value) => { obj.clientPhone = value; } }, metadata: _metadata }, _clientPhone_initializers, _clientPhone_extraInitializers);
            __esDecorate(null, null, _clientEmail_decorators, { kind: "field", name: "clientEmail", static: false, private: false, access: { has: obj => "clientEmail" in obj, get: obj => obj.clientEmail, set: (obj, value) => { obj.clientEmail = value; } }, metadata: _metadata }, _clientEmail_initializers, _clientEmail_extraInitializers);
            __esDecorate(null, null, _shippingCost_decorators, { kind: "field", name: "shippingCost", static: false, private: false, access: { has: obj => "shippingCost" in obj, get: obj => obj.shippingCost, set: (obj, value) => { obj.shippingCost = value; } }, metadata: _metadata }, _shippingCost_initializers, _shippingCost_extraInitializers);
            __esDecorate(null, null, _discount_decorators, { kind: "field", name: "discount", static: false, private: false, access: { has: obj => "discount" in obj, get: obj => obj.discount, set: (obj, value) => { obj.discount = value; } }, metadata: _metadata }, _discount_initializers, _discount_extraInitializers);
            __esDecorate(null, null, _orderStatus_decorators, { kind: "field", name: "orderStatus", static: false, private: false, access: { has: obj => "orderStatus" in obj, get: obj => obj.orderStatus, set: (obj, value) => { obj.orderStatus = value; } }, metadata: _metadata }, _orderStatus_initializers, _orderStatus_extraInitializers);
            __esDecorate(null, null, _paymentStatus_decorators, { kind: "field", name: "paymentStatus", static: false, private: false, access: { has: obj => "paymentStatus" in obj, get: obj => obj.paymentStatus, set: (obj, value) => { obj.paymentStatus = value; } }, metadata: _metadata }, _paymentStatus_initializers, _paymentStatus_extraInitializers);
            __esDecorate(null, null, _items_decorators, { kind: "field", name: "items", static: false, private: false, access: { has: obj => "items" in obj, get: obj => obj.items, set: (obj, value) => { obj.items = value; } }, metadata: _metadata }, _items_initializers, _items_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        clientId = __runInitializers(this, _clientId_initializers, void 0);
        clientName = (__runInitializers(this, _clientId_extraInitializers), __runInitializers(this, _clientName_initializers, void 0));
        clientPhone = (__runInitializers(this, _clientName_extraInitializers), __runInitializers(this, _clientPhone_initializers, void 0));
        clientEmail = (__runInitializers(this, _clientPhone_extraInitializers), __runInitializers(this, _clientEmail_initializers, void 0));
        shippingCost = (__runInitializers(this, _clientEmail_extraInitializers), __runInitializers(this, _shippingCost_initializers, void 0));
        discount = (__runInitializers(this, _shippingCost_extraInitializers), __runInitializers(this, _discount_initializers, void 0));
        orderStatus = (__runInitializers(this, _discount_extraInitializers), __runInitializers(this, _orderStatus_initializers, void 0));
        paymentStatus = (__runInitializers(this, _orderStatus_extraInitializers), __runInitializers(this, _paymentStatus_initializers, void 0));
        items = (__runInitializers(this, _paymentStatus_extraInitializers), __runInitializers(this, _items_initializers, void 0));
        constructor() {
            __runInitializers(this, _items_extraInitializers);
        }
    };
})();
export { CreateOrderDto };
