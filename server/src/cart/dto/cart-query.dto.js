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
import { IsOptional, IsEnum, IsString, IsInt, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
export var CartSortBy;
(function (CartSortBy) {
    CartSortBy["CREATED_AT"] = "createdAt";
    CartSortBy["UPDATED_AT"] = "updatedAt";
    CartSortBy["TOTAL_AMOUNT"] = "totalAmount";
    CartSortBy["TOTAL_ITEMS"] = "totalItems";
})(CartSortBy || (CartSortBy = {}));
export var SortOrder;
(function (SortOrder) {
    SortOrder["ASC"] = "asc";
    SortOrder["DESC"] = "desc";
})(SortOrder || (SortOrder = {}));
let CartQueryDto = (() => {
    let _userId_decorators;
    let _userId_initializers = [];
    let _userId_extraInitializers = [];
    let _minItems_decorators;
    let _minItems_initializers = [];
    let _minItems_extraInitializers = [];
    let _maxItems_decorators;
    let _maxItems_initializers = [];
    let _maxItems_extraInitializers = [];
    let _minAmount_decorators;
    let _minAmount_initializers = [];
    let _minAmount_extraInitializers = [];
    let _maxAmount_decorators;
    let _maxAmount_initializers = [];
    let _maxAmount_extraInitializers = [];
    let _createdAfter_decorators;
    let _createdAfter_initializers = [];
    let _createdAfter_extraInitializers = [];
    let _createdBefore_decorators;
    let _createdBefore_initializers = [];
    let _createdBefore_extraInitializers = [];
    let _sortBy_decorators;
    let _sortBy_initializers = [];
    let _sortBy_extraInitializers = [];
    let _sortOrder_decorators;
    let _sortOrder_initializers = [];
    let _sortOrder_extraInitializers = [];
    let _page_decorators;
    let _page_initializers = [];
    let _page_extraInitializers = [];
    let _limit_decorators;
    let _limit_initializers = [];
    let _limit_extraInitializers = [];
    return class CartQueryDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _userId_decorators = [ApiPropertyOptional({
                    description: 'Filtrer par ID utilisateur',
                    example: 'user-uuid',
                }), IsOptional(), IsString()];
            _minItems_decorators = [ApiPropertyOptional({
                    description: "Nombre minimum d'articles",
                    example: 1,
                    minimum: 0,
                }), IsOptional(), Type(() => Number), IsInt({ message: 'Le minimum doit être un nombre entier' }), Min(0, { message: 'Le minimum ne peut pas être négatif' })];
            _maxItems_decorators = [ApiPropertyOptional({
                    description: "Nombre maximum d'articles",
                    example: 50,
                    minimum: 0,
                }), IsOptional(), Type(() => Number), IsInt({ message: 'Le maximum doit être un nombre entier' }), Min(0, { message: 'Le maximum ne peut pas être négatif' })];
            _minAmount_decorators = [ApiPropertyOptional({
                    description: 'Montant minimum du panier',
                    example: 0,
                    minimum: 0,
                }), IsOptional(), Type(() => Number), IsInt({ message: 'Le montant minimum doit être un nombre' }), Min(0, { message: 'Le montant minimum ne peut pas être négatif' })];
            _maxAmount_decorators = [ApiPropertyOptional({
                    description: 'Montant maximum du panier',
                    example: 10000,
                    minimum: 0,
                }), IsOptional(), Type(() => Number), IsInt({ message: 'Le montant maximum doit être un nombre' }), Min(0, { message: 'Le montant maximum ne peut pas être négatif' })];
            _createdAfter_decorators = [ApiPropertyOptional({
                    description: 'Date de création minimale (YYYY-MM-DD)',
                    example: '2024-01-01',
                }), IsOptional(), IsString()];
            _createdBefore_decorators = [ApiPropertyOptional({
                    description: 'Date de création maximale (YYYY-MM-DD)',
                    example: '2024-12-31',
                }), IsOptional(), IsString()];
            _sortBy_decorators = [ApiPropertyOptional({
                    description: 'Champ de tri',
                    enum: CartSortBy,
                    example: CartSortBy.CREATED_AT,
                }), IsOptional(), IsEnum(CartSortBy, {
                    message: 'Le champ de tri doit être parmi les valeurs autorisées',
                })];
            _sortOrder_decorators = [ApiPropertyOptional({
                    description: 'Ordre de tri',
                    enum: SortOrder,
                    example: SortOrder.DESC,
                }), IsOptional(), IsEnum(SortOrder, {
                    message: "L'ordre de tri doit être asc ou desc",
                })];
            _page_decorators = [ApiPropertyOptional({
                    description: 'Page pour la pagination',
                    example: 1,
                    minimum: 1,
                }), IsOptional(), Type(() => Number), IsInt({ message: 'La page doit être un nombre entier' }), Min(1, { message: 'La page doit être au moins 1' })];
            _limit_decorators = [ApiPropertyOptional({
                    description: 'Nombre de résultats par page',
                    example: 20,
                    minimum: 1,
                    maximum: 100,
                }), IsOptional(), Type(() => Number), IsInt({ message: 'La limite doit être un nombre entier' }), Min(1, { message: 'La limite doit être au moins 1' }), Max(100, { message: 'La limite ne peut pas dépasser 100' })];
            __esDecorate(null, null, _userId_decorators, { kind: "field", name: "userId", static: false, private: false, access: { has: obj => "userId" in obj, get: obj => obj.userId, set: (obj, value) => { obj.userId = value; } }, metadata: _metadata }, _userId_initializers, _userId_extraInitializers);
            __esDecorate(null, null, _minItems_decorators, { kind: "field", name: "minItems", static: false, private: false, access: { has: obj => "minItems" in obj, get: obj => obj.minItems, set: (obj, value) => { obj.minItems = value; } }, metadata: _metadata }, _minItems_initializers, _minItems_extraInitializers);
            __esDecorate(null, null, _maxItems_decorators, { kind: "field", name: "maxItems", static: false, private: false, access: { has: obj => "maxItems" in obj, get: obj => obj.maxItems, set: (obj, value) => { obj.maxItems = value; } }, metadata: _metadata }, _maxItems_initializers, _maxItems_extraInitializers);
            __esDecorate(null, null, _minAmount_decorators, { kind: "field", name: "minAmount", static: false, private: false, access: { has: obj => "minAmount" in obj, get: obj => obj.minAmount, set: (obj, value) => { obj.minAmount = value; } }, metadata: _metadata }, _minAmount_initializers, _minAmount_extraInitializers);
            __esDecorate(null, null, _maxAmount_decorators, { kind: "field", name: "maxAmount", static: false, private: false, access: { has: obj => "maxAmount" in obj, get: obj => obj.maxAmount, set: (obj, value) => { obj.maxAmount = value; } }, metadata: _metadata }, _maxAmount_initializers, _maxAmount_extraInitializers);
            __esDecorate(null, null, _createdAfter_decorators, { kind: "field", name: "createdAfter", static: false, private: false, access: { has: obj => "createdAfter" in obj, get: obj => obj.createdAfter, set: (obj, value) => { obj.createdAfter = value; } }, metadata: _metadata }, _createdAfter_initializers, _createdAfter_extraInitializers);
            __esDecorate(null, null, _createdBefore_decorators, { kind: "field", name: "createdBefore", static: false, private: false, access: { has: obj => "createdBefore" in obj, get: obj => obj.createdBefore, set: (obj, value) => { obj.createdBefore = value; } }, metadata: _metadata }, _createdBefore_initializers, _createdBefore_extraInitializers);
            __esDecorate(null, null, _sortBy_decorators, { kind: "field", name: "sortBy", static: false, private: false, access: { has: obj => "sortBy" in obj, get: obj => obj.sortBy, set: (obj, value) => { obj.sortBy = value; } }, metadata: _metadata }, _sortBy_initializers, _sortBy_extraInitializers);
            __esDecorate(null, null, _sortOrder_decorators, { kind: "field", name: "sortOrder", static: false, private: false, access: { has: obj => "sortOrder" in obj, get: obj => obj.sortOrder, set: (obj, value) => { obj.sortOrder = value; } }, metadata: _metadata }, _sortOrder_initializers, _sortOrder_extraInitializers);
            __esDecorate(null, null, _page_decorators, { kind: "field", name: "page", static: false, private: false, access: { has: obj => "page" in obj, get: obj => obj.page, set: (obj, value) => { obj.page = value; } }, metadata: _metadata }, _page_initializers, _page_extraInitializers);
            __esDecorate(null, null, _limit_decorators, { kind: "field", name: "limit", static: false, private: false, access: { has: obj => "limit" in obj, get: obj => obj.limit, set: (obj, value) => { obj.limit = value; } }, metadata: _metadata }, _limit_initializers, _limit_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        userId = __runInitializers(this, _userId_initializers, void 0);
        minItems = (__runInitializers(this, _userId_extraInitializers), __runInitializers(this, _minItems_initializers, void 0));
        maxItems = (__runInitializers(this, _minItems_extraInitializers), __runInitializers(this, _maxItems_initializers, void 0));
        minAmount = (__runInitializers(this, _maxItems_extraInitializers), __runInitializers(this, _minAmount_initializers, void 0));
        maxAmount = (__runInitializers(this, _minAmount_extraInitializers), __runInitializers(this, _maxAmount_initializers, void 0));
        createdAfter = (__runInitializers(this, _maxAmount_extraInitializers), __runInitializers(this, _createdAfter_initializers, void 0));
        createdBefore = (__runInitializers(this, _createdAfter_extraInitializers), __runInitializers(this, _createdBefore_initializers, void 0));
        sortBy = (__runInitializers(this, _createdBefore_extraInitializers), __runInitializers(this, _sortBy_initializers, void 0));
        sortOrder = (__runInitializers(this, _sortBy_extraInitializers), __runInitializers(this, _sortOrder_initializers, void 0));
        page = (__runInitializers(this, _sortOrder_extraInitializers), __runInitializers(this, _page_initializers, 1));
        limit = (__runInitializers(this, _page_extraInitializers), __runInitializers(this, _limit_initializers, 20));
        constructor() {
            __runInitializers(this, _limit_extraInitializers);
        }
    };
})();
export { CartQueryDto };
