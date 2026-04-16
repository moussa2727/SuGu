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
import { ApiProperty } from '@nestjs/swagger';
let CartItemResponseDto = (() => {
    let _id_decorators;
    let _id_initializers = [];
    let _id_extraInitializers = [];
    let _productId_decorators;
    let _productId_initializers = [];
    let _productId_extraInitializers = [];
    let _productName_decorators;
    let _productName_initializers = [];
    let _productName_extraInitializers = [];
    let _productImage_decorators;
    let _productImage_initializers = [];
    let _productImage_extraInitializers = [];
    let _quantity_decorators;
    let _quantity_initializers = [];
    let _quantity_extraInitializers = [];
    let _unitPrice_decorators;
    let _unitPrice_initializers = [];
    let _unitPrice_extraInitializers = [];
    let _subtotal_decorators;
    let _subtotal_initializers = [];
    let _subtotal_extraInitializers = [];
    let _createdAt_decorators;
    let _createdAt_initializers = [];
    let _createdAt_extraInitializers = [];
    let _updatedAt_decorators;
    let _updatedAt_initializers = [];
    let _updatedAt_extraInitializers = [];
    return class CartItemResponseDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _id_decorators = [ApiProperty()];
            _productId_decorators = [ApiProperty()];
            _productName_decorators = [ApiProperty()];
            _productImage_decorators = [ApiProperty({ nullable: true })];
            _quantity_decorators = [ApiProperty()];
            _unitPrice_decorators = [ApiProperty()];
            _subtotal_decorators = [ApiProperty()];
            _createdAt_decorators = [ApiProperty()];
            _updatedAt_decorators = [ApiProperty()];
            __esDecorate(null, null, _id_decorators, { kind: "field", name: "id", static: false, private: false, access: { has: obj => "id" in obj, get: obj => obj.id, set: (obj, value) => { obj.id = value; } }, metadata: _metadata }, _id_initializers, _id_extraInitializers);
            __esDecorate(null, null, _productId_decorators, { kind: "field", name: "productId", static: false, private: false, access: { has: obj => "productId" in obj, get: obj => obj.productId, set: (obj, value) => { obj.productId = value; } }, metadata: _metadata }, _productId_initializers, _productId_extraInitializers);
            __esDecorate(null, null, _productName_decorators, { kind: "field", name: "productName", static: false, private: false, access: { has: obj => "productName" in obj, get: obj => obj.productName, set: (obj, value) => { obj.productName = value; } }, metadata: _metadata }, _productName_initializers, _productName_extraInitializers);
            __esDecorate(null, null, _productImage_decorators, { kind: "field", name: "productImage", static: false, private: false, access: { has: obj => "productImage" in obj, get: obj => obj.productImage, set: (obj, value) => { obj.productImage = value; } }, metadata: _metadata }, _productImage_initializers, _productImage_extraInitializers);
            __esDecorate(null, null, _quantity_decorators, { kind: "field", name: "quantity", static: false, private: false, access: { has: obj => "quantity" in obj, get: obj => obj.quantity, set: (obj, value) => { obj.quantity = value; } }, metadata: _metadata }, _quantity_initializers, _quantity_extraInitializers);
            __esDecorate(null, null, _unitPrice_decorators, { kind: "field", name: "unitPrice", static: false, private: false, access: { has: obj => "unitPrice" in obj, get: obj => obj.unitPrice, set: (obj, value) => { obj.unitPrice = value; } }, metadata: _metadata }, _unitPrice_initializers, _unitPrice_extraInitializers);
            __esDecorate(null, null, _subtotal_decorators, { kind: "field", name: "subtotal", static: false, private: false, access: { has: obj => "subtotal" in obj, get: obj => obj.subtotal, set: (obj, value) => { obj.subtotal = value; } }, metadata: _metadata }, _subtotal_initializers, _subtotal_extraInitializers);
            __esDecorate(null, null, _createdAt_decorators, { kind: "field", name: "createdAt", static: false, private: false, access: { has: obj => "createdAt" in obj, get: obj => obj.createdAt, set: (obj, value) => { obj.createdAt = value; } }, metadata: _metadata }, _createdAt_initializers, _createdAt_extraInitializers);
            __esDecorate(null, null, _updatedAt_decorators, { kind: "field", name: "updatedAt", static: false, private: false, access: { has: obj => "updatedAt" in obj, get: obj => obj.updatedAt, set: (obj, value) => { obj.updatedAt = value; } }, metadata: _metadata }, _updatedAt_initializers, _updatedAt_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        id = __runInitializers(this, _id_initializers, void 0);
        productId = (__runInitializers(this, _id_extraInitializers), __runInitializers(this, _productId_initializers, void 0));
        productName = (__runInitializers(this, _productId_extraInitializers), __runInitializers(this, _productName_initializers, void 0));
        productImage = (__runInitializers(this, _productName_extraInitializers), __runInitializers(this, _productImage_initializers, void 0));
        quantity = (__runInitializers(this, _productImage_extraInitializers), __runInitializers(this, _quantity_initializers, void 0));
        unitPrice = (__runInitializers(this, _quantity_extraInitializers), __runInitializers(this, _unitPrice_initializers, void 0));
        subtotal = (__runInitializers(this, _unitPrice_extraInitializers), __runInitializers(this, _subtotal_initializers, void 0));
        createdAt = (__runInitializers(this, _subtotal_extraInitializers), __runInitializers(this, _createdAt_initializers, void 0));
        updatedAt = (__runInitializers(this, _createdAt_extraInitializers), __runInitializers(this, _updatedAt_initializers, void 0));
        constructor() {
            __runInitializers(this, _updatedAt_extraInitializers);
        }
    };
})();
export { CartItemResponseDto };
let CartResponseDto = (() => {
    let _id_decorators;
    let _id_initializers = [];
    let _id_extraInitializers = [];
    let _userId_decorators;
    let _userId_initializers = [];
    let _userId_extraInitializers = [];
    let _items_decorators;
    let _items_initializers = [];
    let _items_extraInitializers = [];
    let _totalItems_decorators;
    let _totalItems_initializers = [];
    let _totalItems_extraInitializers = [];
    let _totalAmount_decorators;
    let _totalAmount_initializers = [];
    let _totalAmount_extraInitializers = [];
    let _createdAt_decorators;
    let _createdAt_initializers = [];
    let _createdAt_extraInitializers = [];
    let _updatedAt_decorators;
    let _updatedAt_initializers = [];
    let _updatedAt_extraInitializers = [];
    return class CartResponseDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _id_decorators = [ApiProperty()];
            _userId_decorators = [ApiProperty()];
            _items_decorators = [ApiProperty({ type: [CartItemResponseDto] })];
            _totalItems_decorators = [ApiProperty()];
            _totalAmount_decorators = [ApiProperty()];
            _createdAt_decorators = [ApiProperty()];
            _updatedAt_decorators = [ApiProperty()];
            __esDecorate(null, null, _id_decorators, { kind: "field", name: "id", static: false, private: false, access: { has: obj => "id" in obj, get: obj => obj.id, set: (obj, value) => { obj.id = value; } }, metadata: _metadata }, _id_initializers, _id_extraInitializers);
            __esDecorate(null, null, _userId_decorators, { kind: "field", name: "userId", static: false, private: false, access: { has: obj => "userId" in obj, get: obj => obj.userId, set: (obj, value) => { obj.userId = value; } }, metadata: _metadata }, _userId_initializers, _userId_extraInitializers);
            __esDecorate(null, null, _items_decorators, { kind: "field", name: "items", static: false, private: false, access: { has: obj => "items" in obj, get: obj => obj.items, set: (obj, value) => { obj.items = value; } }, metadata: _metadata }, _items_initializers, _items_extraInitializers);
            __esDecorate(null, null, _totalItems_decorators, { kind: "field", name: "totalItems", static: false, private: false, access: { has: obj => "totalItems" in obj, get: obj => obj.totalItems, set: (obj, value) => { obj.totalItems = value; } }, metadata: _metadata }, _totalItems_initializers, _totalItems_extraInitializers);
            __esDecorate(null, null, _totalAmount_decorators, { kind: "field", name: "totalAmount", static: false, private: false, access: { has: obj => "totalAmount" in obj, get: obj => obj.totalAmount, set: (obj, value) => { obj.totalAmount = value; } }, metadata: _metadata }, _totalAmount_initializers, _totalAmount_extraInitializers);
            __esDecorate(null, null, _createdAt_decorators, { kind: "field", name: "createdAt", static: false, private: false, access: { has: obj => "createdAt" in obj, get: obj => obj.createdAt, set: (obj, value) => { obj.createdAt = value; } }, metadata: _metadata }, _createdAt_initializers, _createdAt_extraInitializers);
            __esDecorate(null, null, _updatedAt_decorators, { kind: "field", name: "updatedAt", static: false, private: false, access: { has: obj => "updatedAt" in obj, get: obj => obj.updatedAt, set: (obj, value) => { obj.updatedAt = value; } }, metadata: _metadata }, _updatedAt_initializers, _updatedAt_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        id = __runInitializers(this, _id_initializers, void 0);
        userId = (__runInitializers(this, _id_extraInitializers), __runInitializers(this, _userId_initializers, void 0));
        items = (__runInitializers(this, _userId_extraInitializers), __runInitializers(this, _items_initializers, void 0));
        totalItems = (__runInitializers(this, _items_extraInitializers), __runInitializers(this, _totalItems_initializers, void 0));
        totalAmount = (__runInitializers(this, _totalItems_extraInitializers), __runInitializers(this, _totalAmount_initializers, void 0));
        createdAt = (__runInitializers(this, _totalAmount_extraInitializers), __runInitializers(this, _createdAt_initializers, void 0));
        updatedAt = (__runInitializers(this, _createdAt_extraInitializers), __runInitializers(this, _updatedAt_initializers, void 0));
        constructor() {
            __runInitializers(this, _updatedAt_extraInitializers);
        }
    };
})();
export { CartResponseDto };
let CartConflictDto = (() => {
    let _productId_decorators;
    let _productId_initializers = [];
    let _productId_extraInitializers = [];
    let _productName_decorators;
    let _productName_initializers = [];
    let _productName_extraInitializers = [];
    let _localQuantity_decorators;
    let _localQuantity_initializers = [];
    let _localQuantity_extraInitializers = [];
    let _serverQuantity_decorators;
    let _serverQuantity_initializers = [];
    let _serverQuantity_extraInitializers = [];
    let _resolvedQuantity_decorators;
    let _resolvedQuantity_initializers = [];
    let _resolvedQuantity_extraInitializers = [];
    return class CartConflictDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _productId_decorators = [ApiProperty()];
            _productName_decorators = [ApiProperty()];
            _localQuantity_decorators = [ApiProperty()];
            _serverQuantity_decorators = [ApiProperty()];
            _resolvedQuantity_decorators = [ApiProperty()];
            __esDecorate(null, null, _productId_decorators, { kind: "field", name: "productId", static: false, private: false, access: { has: obj => "productId" in obj, get: obj => obj.productId, set: (obj, value) => { obj.productId = value; } }, metadata: _metadata }, _productId_initializers, _productId_extraInitializers);
            __esDecorate(null, null, _productName_decorators, { kind: "field", name: "productName", static: false, private: false, access: { has: obj => "productName" in obj, get: obj => obj.productName, set: (obj, value) => { obj.productName = value; } }, metadata: _metadata }, _productName_initializers, _productName_extraInitializers);
            __esDecorate(null, null, _localQuantity_decorators, { kind: "field", name: "localQuantity", static: false, private: false, access: { has: obj => "localQuantity" in obj, get: obj => obj.localQuantity, set: (obj, value) => { obj.localQuantity = value; } }, metadata: _metadata }, _localQuantity_initializers, _localQuantity_extraInitializers);
            __esDecorate(null, null, _serverQuantity_decorators, { kind: "field", name: "serverQuantity", static: false, private: false, access: { has: obj => "serverQuantity" in obj, get: obj => obj.serverQuantity, set: (obj, value) => { obj.serverQuantity = value; } }, metadata: _metadata }, _serverQuantity_initializers, _serverQuantity_extraInitializers);
            __esDecorate(null, null, _resolvedQuantity_decorators, { kind: "field", name: "resolvedQuantity", static: false, private: false, access: { has: obj => "resolvedQuantity" in obj, get: obj => obj.resolvedQuantity, set: (obj, value) => { obj.resolvedQuantity = value; } }, metadata: _metadata }, _resolvedQuantity_initializers, _resolvedQuantity_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        productId = __runInitializers(this, _productId_initializers, void 0);
        productName = (__runInitializers(this, _productId_extraInitializers), __runInitializers(this, _productName_initializers, void 0));
        localQuantity = (__runInitializers(this, _productName_extraInitializers), __runInitializers(this, _localQuantity_initializers, void 0));
        serverQuantity = (__runInitializers(this, _localQuantity_extraInitializers), __runInitializers(this, _serverQuantity_initializers, void 0));
        resolvedQuantity = (__runInitializers(this, _serverQuantity_extraInitializers), __runInitializers(this, _resolvedQuantity_initializers, void 0));
        constructor() {
            __runInitializers(this, _resolvedQuantity_extraInitializers);
        }
    };
})();
export { CartConflictDto };
let CartItemValidationDto = (() => {
    let _valid_decorators;
    let _valid_initializers = [];
    let _valid_extraInitializers = [];
    let _item_decorators;
    let _item_initializers = [];
    let _item_extraInitializers = [];
    let _errors_decorators;
    let _errors_initializers = [];
    let _errors_extraInitializers = [];
    let _warnings_decorators;
    let _warnings_initializers = [];
    let _warnings_extraInitializers = [];
    return class CartItemValidationDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _valid_decorators = [ApiProperty()];
            _item_decorators = [ApiProperty({ type: CartItemResponseDto })];
            _errors_decorators = [ApiProperty({ type: [String], required: false })];
            _warnings_decorators = [ApiProperty({ type: [String], required: false })];
            __esDecorate(null, null, _valid_decorators, { kind: "field", name: "valid", static: false, private: false, access: { has: obj => "valid" in obj, get: obj => obj.valid, set: (obj, value) => { obj.valid = value; } }, metadata: _metadata }, _valid_initializers, _valid_extraInitializers);
            __esDecorate(null, null, _item_decorators, { kind: "field", name: "item", static: false, private: false, access: { has: obj => "item" in obj, get: obj => obj.item, set: (obj, value) => { obj.item = value; } }, metadata: _metadata }, _item_initializers, _item_extraInitializers);
            __esDecorate(null, null, _errors_decorators, { kind: "field", name: "errors", static: false, private: false, access: { has: obj => "errors" in obj, get: obj => obj.errors, set: (obj, value) => { obj.errors = value; } }, metadata: _metadata }, _errors_initializers, _errors_extraInitializers);
            __esDecorate(null, null, _warnings_decorators, { kind: "field", name: "warnings", static: false, private: false, access: { has: obj => "warnings" in obj, get: obj => obj.warnings, set: (obj, value) => { obj.warnings = value; } }, metadata: _metadata }, _warnings_initializers, _warnings_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        valid = __runInitializers(this, _valid_initializers, void 0);
        item = (__runInitializers(this, _valid_extraInitializers), __runInitializers(this, _item_initializers, void 0));
        errors = (__runInitializers(this, _item_extraInitializers), __runInitializers(this, _errors_initializers, void 0));
        warnings = (__runInitializers(this, _errors_extraInitializers), __runInitializers(this, _warnings_initializers, void 0));
        constructor() {
            __runInitializers(this, _warnings_extraInitializers);
        }
    };
})();
export { CartItemValidationDto };
let CartValidationResultDto = (() => {
    let _valid_decorators;
    let _valid_initializers = [];
    let _valid_extraInitializers = [];
    let _items_decorators;
    let _items_initializers = [];
    let _items_extraInitializers = [];
    let _totalErrors_decorators;
    let _totalErrors_initializers = [];
    let _totalErrors_extraInitializers = [];
    let _totalWarnings_decorators;
    let _totalWarnings_initializers = [];
    let _totalWarnings_extraInitializers = [];
    let _canCheckout_decorators;
    let _canCheckout_initializers = [];
    let _canCheckout_extraInitializers = [];
    return class CartValidationResultDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _valid_decorators = [ApiProperty()];
            _items_decorators = [ApiProperty({ type: [CartItemValidationDto] })];
            _totalErrors_decorators = [ApiProperty({ type: [String] })];
            _totalWarnings_decorators = [ApiProperty({ type: [String] })];
            _canCheckout_decorators = [ApiProperty()];
            __esDecorate(null, null, _valid_decorators, { kind: "field", name: "valid", static: false, private: false, access: { has: obj => "valid" in obj, get: obj => obj.valid, set: (obj, value) => { obj.valid = value; } }, metadata: _metadata }, _valid_initializers, _valid_extraInitializers);
            __esDecorate(null, null, _items_decorators, { kind: "field", name: "items", static: false, private: false, access: { has: obj => "items" in obj, get: obj => obj.items, set: (obj, value) => { obj.items = value; } }, metadata: _metadata }, _items_initializers, _items_extraInitializers);
            __esDecorate(null, null, _totalErrors_decorators, { kind: "field", name: "totalErrors", static: false, private: false, access: { has: obj => "totalErrors" in obj, get: obj => obj.totalErrors, set: (obj, value) => { obj.totalErrors = value; } }, metadata: _metadata }, _totalErrors_initializers, _totalErrors_extraInitializers);
            __esDecorate(null, null, _totalWarnings_decorators, { kind: "field", name: "totalWarnings", static: false, private: false, access: { has: obj => "totalWarnings" in obj, get: obj => obj.totalWarnings, set: (obj, value) => { obj.totalWarnings = value; } }, metadata: _metadata }, _totalWarnings_initializers, _totalWarnings_extraInitializers);
            __esDecorate(null, null, _canCheckout_decorators, { kind: "field", name: "canCheckout", static: false, private: false, access: { has: obj => "canCheckout" in obj, get: obj => obj.canCheckout, set: (obj, value) => { obj.canCheckout = value; } }, metadata: _metadata }, _canCheckout_initializers, _canCheckout_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        valid = __runInitializers(this, _valid_initializers, void 0);
        items = (__runInitializers(this, _valid_extraInitializers), __runInitializers(this, _items_initializers, void 0));
        totalErrors = (__runInitializers(this, _items_extraInitializers), __runInitializers(this, _totalErrors_initializers, void 0));
        totalWarnings = (__runInitializers(this, _totalErrors_extraInitializers), __runInitializers(this, _totalWarnings_initializers, void 0));
        canCheckout = (__runInitializers(this, _totalWarnings_extraInitializers), __runInitializers(this, _canCheckout_initializers, void 0));
        constructor() {
            __runInitializers(this, _canCheckout_extraInitializers);
        }
    };
})();
export { CartValidationResultDto };
let CartSyncResultDto = (() => {
    let _success_decorators;
    let _success_initializers = [];
    let _success_extraInitializers = [];
    let _syncedItems_decorators;
    let _syncedItems_initializers = [];
    let _syncedItems_extraInitializers = [];
    let _updatedItems_decorators;
    let _updatedItems_initializers = [];
    let _updatedItems_extraInitializers = [];
    let _removedItems_decorators;
    let _removedItems_initializers = [];
    let _removedItems_extraInitializers = [];
    let _conflicts_decorators;
    let _conflicts_initializers = [];
    let _conflicts_extraInitializers = [];
    return class CartSyncResultDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _success_decorators = [ApiProperty()];
            _syncedItems_decorators = [ApiProperty()];
            _updatedItems_decorators = [ApiProperty({ type: [CartItemResponseDto] })];
            _removedItems_decorators = [ApiProperty({ type: [String] })];
            _conflicts_decorators = [ApiProperty({ type: [CartConflictDto] })];
            __esDecorate(null, null, _success_decorators, { kind: "field", name: "success", static: false, private: false, access: { has: obj => "success" in obj, get: obj => obj.success, set: (obj, value) => { obj.success = value; } }, metadata: _metadata }, _success_initializers, _success_extraInitializers);
            __esDecorate(null, null, _syncedItems_decorators, { kind: "field", name: "syncedItems", static: false, private: false, access: { has: obj => "syncedItems" in obj, get: obj => obj.syncedItems, set: (obj, value) => { obj.syncedItems = value; } }, metadata: _metadata }, _syncedItems_initializers, _syncedItems_extraInitializers);
            __esDecorate(null, null, _updatedItems_decorators, { kind: "field", name: "updatedItems", static: false, private: false, access: { has: obj => "updatedItems" in obj, get: obj => obj.updatedItems, set: (obj, value) => { obj.updatedItems = value; } }, metadata: _metadata }, _updatedItems_initializers, _updatedItems_extraInitializers);
            __esDecorate(null, null, _removedItems_decorators, { kind: "field", name: "removedItems", static: false, private: false, access: { has: obj => "removedItems" in obj, get: obj => obj.removedItems, set: (obj, value) => { obj.removedItems = value; } }, metadata: _metadata }, _removedItems_initializers, _removedItems_extraInitializers);
            __esDecorate(null, null, _conflicts_decorators, { kind: "field", name: "conflicts", static: false, private: false, access: { has: obj => "conflicts" in obj, get: obj => obj.conflicts, set: (obj, value) => { obj.conflicts = value; } }, metadata: _metadata }, _conflicts_initializers, _conflicts_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        success = __runInitializers(this, _success_initializers, void 0);
        syncedItems = (__runInitializers(this, _success_extraInitializers), __runInitializers(this, _syncedItems_initializers, void 0));
        updatedItems = (__runInitializers(this, _syncedItems_extraInitializers), __runInitializers(this, _updatedItems_initializers, void 0));
        removedItems = (__runInitializers(this, _updatedItems_extraInitializers), __runInitializers(this, _removedItems_initializers, void 0));
        conflicts = (__runInitializers(this, _removedItems_extraInitializers), __runInitializers(this, _conflicts_initializers, void 0));
        constructor() {
            __runInitializers(this, _conflicts_extraInitializers);
        }
    };
})();
export { CartSyncResultDto };
let CartListResponseDto = (() => {
    let _data_decorators;
    let _data_initializers = [];
    let _data_extraInitializers = [];
    let _meta_decorators;
    let _meta_initializers = [];
    let _meta_extraInitializers = [];
    return class CartListResponseDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _data_decorators = [ApiProperty({ type: [CartResponseDto] })];
            _meta_decorators = [ApiProperty()];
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
export { CartListResponseDto };
let CartImportResultDto = (() => {
    let _success_decorators;
    let _success_initializers = [];
    let _success_extraInitializers = [];
    let _importedItems_decorators;
    let _importedItems_initializers = [];
    let _importedItems_extraInitializers = [];
    let _skippedItems_decorators;
    let _skippedItems_initializers = [];
    let _skippedItems_extraInitializers = [];
    let _errors_decorators;
    let _errors_initializers = [];
    let _errors_extraInitializers = [];
    let _cart_decorators;
    let _cart_initializers = [];
    let _cart_extraInitializers = [];
    return class CartImportResultDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _success_decorators = [ApiProperty()];
            _importedItems_decorators = [ApiProperty()];
            _skippedItems_decorators = [ApiProperty()];
            _errors_decorators = [ApiProperty({ type: [String] })];
            _cart_decorators = [ApiProperty({ required: false })];
            __esDecorate(null, null, _success_decorators, { kind: "field", name: "success", static: false, private: false, access: { has: obj => "success" in obj, get: obj => obj.success, set: (obj, value) => { obj.success = value; } }, metadata: _metadata }, _success_initializers, _success_extraInitializers);
            __esDecorate(null, null, _importedItems_decorators, { kind: "field", name: "importedItems", static: false, private: false, access: { has: obj => "importedItems" in obj, get: obj => obj.importedItems, set: (obj, value) => { obj.importedItems = value; } }, metadata: _metadata }, _importedItems_initializers, _importedItems_extraInitializers);
            __esDecorate(null, null, _skippedItems_decorators, { kind: "field", name: "skippedItems", static: false, private: false, access: { has: obj => "skippedItems" in obj, get: obj => obj.skippedItems, set: (obj, value) => { obj.skippedItems = value; } }, metadata: _metadata }, _skippedItems_initializers, _skippedItems_extraInitializers);
            __esDecorate(null, null, _errors_decorators, { kind: "field", name: "errors", static: false, private: false, access: { has: obj => "errors" in obj, get: obj => obj.errors, set: (obj, value) => { obj.errors = value; } }, metadata: _metadata }, _errors_initializers, _errors_extraInitializers);
            __esDecorate(null, null, _cart_decorators, { kind: "field", name: "cart", static: false, private: false, access: { has: obj => "cart" in obj, get: obj => obj.cart, set: (obj, value) => { obj.cart = value; } }, metadata: _metadata }, _cart_initializers, _cart_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        success = __runInitializers(this, _success_initializers, void 0);
        importedItems = (__runInitializers(this, _success_extraInitializers), __runInitializers(this, _importedItems_initializers, void 0));
        skippedItems = (__runInitializers(this, _importedItems_extraInitializers), __runInitializers(this, _skippedItems_initializers, void 0));
        errors = (__runInitializers(this, _skippedItems_extraInitializers), __runInitializers(this, _errors_initializers, void 0));
        cart = (__runInitializers(this, _errors_extraInitializers), __runInitializers(this, _cart_initializers, void 0));
        constructor() {
            __runInitializers(this, _cart_extraInitializers);
        }
    };
})();
export { CartImportResultDto };
