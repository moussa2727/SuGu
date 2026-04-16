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
let CartStatsDto = (() => {
    let _totalCarts_decorators;
    let _totalCarts_initializers = [];
    let _totalCarts_extraInitializers = [];
    let _totalItems_decorators;
    let _totalItems_initializers = [];
    let _totalItems_extraInitializers = [];
    let _totalValue_decorators;
    let _totalValue_initializers = [];
    let _totalValue_extraInitializers = [];
    let _averageCartValue_decorators;
    let _averageCartValue_initializers = [];
    let _averageCartValue_extraInitializers = [];
    let _averageItemsPerCart_decorators;
    let _averageItemsPerCart_initializers = [];
    let _averageItemsPerCart_extraInitializers = [];
    let _cartsConvertedToday_decorators;
    let _cartsConvertedToday_initializers = [];
    let _cartsConvertedToday_extraInitializers = [];
    let _conversionRate_decorators;
    let _conversionRate_initializers = [];
    let _conversionRate_extraInitializers = [];
    let _topProducts_decorators;
    let _topProducts_initializers = [];
    let _topProducts_extraInitializers = [];
    let _itemsDistribution_decorators;
    let _itemsDistribution_initializers = [];
    let _itemsDistribution_extraInitializers = [];
    return class CartStatsDto {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _totalCarts_decorators = [ApiProperty({
                    description: 'Nombre total de paniers actifs',
                    example: 1250,
                })];
            _totalItems_decorators = [ApiProperty({
                    description: "Nombre total d'articles dans tous les paniers",
                    example: 4580,
                })];
            _totalValue_decorators = [ApiProperty({
                    description: 'Valeur totale de tous les paniers',
                    example: 125750.5,
                })];
            _averageCartValue_decorators = [ApiProperty({
                    description: 'Valeur moyenne par panier',
                    example: 100.6,
                })];
            _averageItemsPerCart_decorators = [ApiProperty({
                    description: "Nombre moyen d'articles par panier",
                    example: 3.66,
                })];
            _cartsConvertedToday_decorators = [ApiProperty({
                    description: "Nombre de paniers convertis en commandes aujourd'hui",
                    example: 45,
                })];
            _conversionRate_decorators = [ApiProperty({
                    description: 'Taux de conversion panier -> commande',
                    example: 3.6,
                })];
            _topProducts_decorators = [ApiProperty({
                    description: 'Top 5 des produits les plus ajoutés aux paniers',
                    type: [Object],
                    example: [
                        { productId: 'prod-1', productName: 'iPhone 15', count: 156 },
                        { productId: 'prod-2', productName: 'MacBook Pro', count: 89 },
                        { productId: 'prod-3', productName: 'AirPods', count: 78 },
                        { productId: 'prod-4', productName: 'iPad Pro', count: 67 },
                        { productId: 'prod-5', productName: 'Apple Watch', count: 45 },
                    ],
                })];
            _itemsDistribution_decorators = [ApiProperty({
                    description: "Répartition des paniers par nombre d'articles",
                    type: [Object],
                    example: [
                        { itemsRange: '1-2', count: 450, percentage: 36.0 },
                        { itemsRange: '3-5', count: 520, percentage: 41.6 },
                        { itemsRange: '6-10', count: 230, percentage: 18.4 },
                        { itemsRange: '10+', count: 50, percentage: 4.0 },
                    ],
                })];
            __esDecorate(null, null, _totalCarts_decorators, { kind: "field", name: "totalCarts", static: false, private: false, access: { has: obj => "totalCarts" in obj, get: obj => obj.totalCarts, set: (obj, value) => { obj.totalCarts = value; } }, metadata: _metadata }, _totalCarts_initializers, _totalCarts_extraInitializers);
            __esDecorate(null, null, _totalItems_decorators, { kind: "field", name: "totalItems", static: false, private: false, access: { has: obj => "totalItems" in obj, get: obj => obj.totalItems, set: (obj, value) => { obj.totalItems = value; } }, metadata: _metadata }, _totalItems_initializers, _totalItems_extraInitializers);
            __esDecorate(null, null, _totalValue_decorators, { kind: "field", name: "totalValue", static: false, private: false, access: { has: obj => "totalValue" in obj, get: obj => obj.totalValue, set: (obj, value) => { obj.totalValue = value; } }, metadata: _metadata }, _totalValue_initializers, _totalValue_extraInitializers);
            __esDecorate(null, null, _averageCartValue_decorators, { kind: "field", name: "averageCartValue", static: false, private: false, access: { has: obj => "averageCartValue" in obj, get: obj => obj.averageCartValue, set: (obj, value) => { obj.averageCartValue = value; } }, metadata: _metadata }, _averageCartValue_initializers, _averageCartValue_extraInitializers);
            __esDecorate(null, null, _averageItemsPerCart_decorators, { kind: "field", name: "averageItemsPerCart", static: false, private: false, access: { has: obj => "averageItemsPerCart" in obj, get: obj => obj.averageItemsPerCart, set: (obj, value) => { obj.averageItemsPerCart = value; } }, metadata: _metadata }, _averageItemsPerCart_initializers, _averageItemsPerCart_extraInitializers);
            __esDecorate(null, null, _cartsConvertedToday_decorators, { kind: "field", name: "cartsConvertedToday", static: false, private: false, access: { has: obj => "cartsConvertedToday" in obj, get: obj => obj.cartsConvertedToday, set: (obj, value) => { obj.cartsConvertedToday = value; } }, metadata: _metadata }, _cartsConvertedToday_initializers, _cartsConvertedToday_extraInitializers);
            __esDecorate(null, null, _conversionRate_decorators, { kind: "field", name: "conversionRate", static: false, private: false, access: { has: obj => "conversionRate" in obj, get: obj => obj.conversionRate, set: (obj, value) => { obj.conversionRate = value; } }, metadata: _metadata }, _conversionRate_initializers, _conversionRate_extraInitializers);
            __esDecorate(null, null, _topProducts_decorators, { kind: "field", name: "topProducts", static: false, private: false, access: { has: obj => "topProducts" in obj, get: obj => obj.topProducts, set: (obj, value) => { obj.topProducts = value; } }, metadata: _metadata }, _topProducts_initializers, _topProducts_extraInitializers);
            __esDecorate(null, null, _itemsDistribution_decorators, { kind: "field", name: "itemsDistribution", static: false, private: false, access: { has: obj => "itemsDistribution" in obj, get: obj => obj.itemsDistribution, set: (obj, value) => { obj.itemsDistribution = value; } }, metadata: _metadata }, _itemsDistribution_initializers, _itemsDistribution_extraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        totalCarts = __runInitializers(this, _totalCarts_initializers, void 0);
        totalItems = (__runInitializers(this, _totalCarts_extraInitializers), __runInitializers(this, _totalItems_initializers, void 0));
        totalValue = (__runInitializers(this, _totalItems_extraInitializers), __runInitializers(this, _totalValue_initializers, void 0));
        averageCartValue = (__runInitializers(this, _totalValue_extraInitializers), __runInitializers(this, _averageCartValue_initializers, void 0));
        averageItemsPerCart = (__runInitializers(this, _averageCartValue_extraInitializers), __runInitializers(this, _averageItemsPerCart_initializers, void 0));
        cartsConvertedToday = (__runInitializers(this, _averageItemsPerCart_extraInitializers), __runInitializers(this, _cartsConvertedToday_initializers, void 0));
        conversionRate = (__runInitializers(this, _cartsConvertedToday_extraInitializers), __runInitializers(this, _conversionRate_initializers, void 0));
        topProducts = (__runInitializers(this, _conversionRate_extraInitializers), __runInitializers(this, _topProducts_initializers, void 0));
        itemsDistribution = (__runInitializers(this, _topProducts_extraInitializers), __runInitializers(this, _itemsDistribution_initializers, void 0));
        constructor() {
            __runInitializers(this, _itemsDistribution_extraInitializers);
        }
    };
})();
export { CartStatsDto };
